import { useConfig } from "$client/hooks/useConfig.ts";
import { walletContext } from "$client/wallet/wallet.ts";
import { useFees } from "$fees";
import { logger } from "$lib/utils/logger.ts";
import { estimateFee } from "$lib/utils/minting/feeCalculations.ts";
import { showSuccess } from "$lib/utils/monitoring/notifications/notificationUtils.ts";
import { debounce } from "$lib/utils/performance/debounce.ts";
import { handleUnknownError } from "$lib/utils/errorHandling.ts";
import type { Config } from "$types/base.d.ts";
import type { SRC20FormState } from "$types/ui.d.ts";
import axiod from "axiod";
import { useCallback, useEffect, useMemo, useState } from "preact/hooks";

export class SRC20FormController {
  private static prepareTxDebounced = debounce(async (
    params: {
      wallet: { address?: string };
      formState: SRC20FormState;
      action: string;
      trxType: string;
      canEstimateFees: (partial: boolean) => boolean;
    },
    callbacks: {
      setFormState: (fn: (prev: SRC20FormState) => SRC20FormState) => void;
      logger: typeof logger;
    },
  ) => {
    const { wallet, formState, action, trxType } = params;
    const { setFormState, logger } = callbacks;

    if (!wallet.address) return;

    // Phase 1: Immediate client-side fee estimation
    try {
      // SRC-20 transactions typically have:
      // 1. Main output (dust to recipient ~333 sats)
      // 2. OP_RETURN output (0 sats for data)
      // 3. Change output (variable, back to sender)
      const outputs = [
        { type: "P2WPKH", value: 333, script: "" }, // Main dust output
        { type: "OP_RETURN", value: 0, script: "" }, // Data output
        { type: "P2WPKH", value: 0, script: "" }, // Change output
      ];

      const immediateEstimate = estimateFee(outputs, formState.fee, 1);
      const dustValue = 333; // Standard SRC-20 dust amount
      const totalEstimate = immediateEstimate + dustValue;

      // Set immediate estimates with hasExactFees: false
      setFormState((prev) => ({
        ...prev,
        psbtFees: {
          minerFee: immediateEstimate,
          estMinerFee: immediateEstimate, // backward compatibility
          totalDustValue: dustValue,
          totalFee: totalEstimate,
          totalValue: totalEstimate, // required by FeeDetails
          hasExactFees: false, // Mark as estimate
          feeRate: formState.fee,
          effectiveFeeRate: formState.fee, // backward compatibility
          estimatedSize: Math.ceil(immediateEstimate / formState.fee),
        },
        isLoading: true, // Show that we're upgrading to exact fees
      }));

      logger.debug("stamps", {
        message: "SRC-20 immediate fee estimate",
        data: {
          action,
          fee: formState.fee,
          immediateEstimate,
          dustValue,
          totalEstimate,
          isEstimate: true,
        },
      });
    } catch (unknownError) {
      const error = handleUnknownError(
        unknownError,
        "Failed to provide immediate fee estimate",
      );
      logger.error("stamps", {
        message: "Failed to provide immediate fee estimate",
        error: error.message,
        errorDetails: {
          name: error.name,
          stack: error.stack,
        },
      });
    }

    // Phase 2: Upgrade to exact fees via API
    try {
      // Determine if we should use dryRun based on wallet connection
      // dryRun: true = estimation with dummy UTXOs (no wallet or insufficient funds)
      // dryRun: false = exact calculation with real UTXOs (connected wallet with funds)
      const shouldUseDryRun = !wallet.address; // Use dryRun if no wallet connected

      const prepareTxPayload = {
        sourceAddress: wallet.address,
        toAddress: action === "transfer" ? formState.toAddress : wallet.address,
        satsPerVB: formState.fee,
        trxType,
        op: action,
        tick: formState.token || "TEST",
        dryRun: shouldUseDryRun, // Dynamic based on wallet state
      };

      // Debug log for prepareTx
      const debugNamespace = action === "deploy"
        ? "src20-deploy"
        : action === "mint"
        ? "src20-mint"
        : "src20-transfer";
      logger.debug(debugNamespace, {
        message: "PrepareTx API call",
        payload: {
          ...prepareTxPayload,
          hasWalletAddress: !!wallet.address,
          walletObject: wallet,
        },
      });

      const response = await axiod.post("/api/v2/src20/create", {
        ...prepareTxPayload,
        ...(action === "deploy" && {
          max: formState.max || "1000",
          lim: formState.lim || "1000",
          dec: formState.dec ? parseInt(formState.dec, 10) : 18,
          ...(formState.x && { x: formState.x }),
          ...(formState.tg && { tg: formState.tg }),
          ...(formState.web && { web: formState.web }),
          ...(formState.email && { email: formState.email }),
          ...(formState.img && { img: formState.img }),
          ...(formState.description && { description: formState.description }),
        }),
        ...(["mint", "transfer"].includes(action) && {
          amt: formState.amt || "1",
        }),
      });

      if (response.data) {
        // Log raw response for debugging
        logger.debug("stamps", {
          message: "Raw PSBT response",
          data: {
            feeDetails: response.data.feeDetails,
            totalOutputValue: response.data.totalOutputValue,
            estMinerFee: response.data.estMinerFee,
            fullResponse: response.data,
          },
        });

        // Extract fee values from response
        const minerFee = Number(response.data.feeDetails?.total) || 0;
        const dustValue = Number(response.data.totalOutputValue) || 1683; // Default to standard SRC20 dust
        const totalValue = minerFee + dustValue;

        logger.debug("stamps", {
          message: "Extracted fee values",
          data: {
            minerFee,
            dustValue,
            totalValue,
            feeDetails: response.data.feeDetails,
            rawResponse: {
              totalOutputValue: response.data.totalOutputValue,
              feeDetails: response.data.feeDetails,
            },
          },
        });

        setFormState((prev) => {
          const newState = {
            ...prev,
            psbtFees: {
              minerFee: Number(response.data.est_miner_fee) || 0,
              estMinerFee: Number(response.data.est_miner_fee) || 0, // backward compatibility
              totalDustValue: Number(response.data.total_dust_value) || 0,
              totalFee: (Number(response.data.est_miner_fee) || 0) +
                (Number(response.data.total_dust_value) || 0),
              totalValue: (Number(response.data.est_miner_fee) || 0) +
                (Number(response.data.total_dust_value) || 0), // required by FeeDetails
              hasExactFees: !shouldUseDryRun, // Exact fees when dryRun=false, estimates when dryRun=true
              feeRate: Number(response.data.feeDetails?.effectiveFeeRate) || 0,
              effectiveFeeRate:
                Number(response.data.feeDetails?.effectiveFeeRate) || 0, // backward compatibility
              estimatedSize: Number(response.data.est_tx_size) ||
                Number(response.data.feeDetails?.estimatedSize) || 0,
              totalVsize: Number(response.data.feeDetails?.totalVsize) || 0,
              hex: response.data.hex,
              inputsToSign: response.data.inputsToSign,
            },
            isLoading: false, // Clear loading state after exact fees are loaded
          };

          logger.debug("stamps", {
            message: "Updated form state with fees",
            data: {
              oldPsbtFees: prev.psbtFees,
              newPsbtFees: newState.psbtFees,
              rawResponse: response.data,
              calculatedTotal: totalValue,
              responseTotal: response.data.fee,
            },
          });

          return newState;
        });
        logger.debug("stamps", {
          message: "SRC-20 fee calculation completed",
          data: {
            action,
            fee: formState.fee,
            shouldUseDryRun,
            hasExactFees: !shouldUseDryRun,
            walletConnected: !!wallet.address,
            estMinerFee: Number(response.data.est_miner_fee) || 0,
            totalDustValue: Number(response.data.total_dust_value) || 0,
          },
        });
      }
    } catch (unknownError) {
      const error = handleUnknownError(unknownError, "Fee calculation failed");
      logger.error("stamps", {
        message: "Fee calculation failed",
        error: error.message,
        errorDetails: {
          name: error.name,
          stack: error.stack,
        },
        data: {
          action,
          token: formState.token,
          fee: formState.fee,
        },
      });

      // Preserve estimates and clear loading state when exact fees fail
      setFormState((prev) => ({
        ...prev,
        isLoading: false,
        // Keep existing psbtFees (estimates) if they exist
      }));
    }
  }, 500);

  private static checkTokenExistenceDebounced = debounce(async (
    token: string,
    setFormState: (fn: (prev: SRC20FormState) => SRC20FormState) => void,
  ) => {
    try {
      const response = await axiod.get(`/api/v2/src20/tick/${token}/deploy`);
      if (response.data && response.data.data) {
        setFormState((prev) => ({
          ...prev,
          tokenError: "This tick already exists.",
        }));
      } else {
        setFormState((prev) => ({ ...prev, tokenError: "" }));
      }
    } catch (unknownError) {
      const error = handleUnknownError(
        unknownError,
        "Error checking tick existence",
      );
      console.error("Error checking tick existence:", error.message);
      setFormState((prev) => ({ ...prev, tokenError: "" }));
    }
  }, 800);

  static prepareTx(
    ...args: Parameters<typeof SRC20FormController.prepareTxDebounced>
  ) {
    return this.prepareTxDebounced(...args);
  }

  static checkTokenExistence(
    ...args: Parameters<typeof SRC20FormController.checkTokenExistenceDebounced>
  ) {
    return this.checkTokenExistenceDebounced(...args);
  }

  static cancelPrepareTx() {
    this.prepareTxDebounced.cancel();
  }

  static cancelTokenCheck() {
    this.checkTokenExistenceDebounced.cancel();
  }
}

export function useSRC20Form(
  action: string,
  trxType: "olga" | "multisig" = "multisig",
  initialToken?: string,
) {
  logger.debug("ui", {
    message: "useSRC20Form initialized",
    action,
    trxType,
    initialToken,
  });

  const { config, isLoading: configLoading, error: configError } = useConfig<
    Config
  >();
  const {
    fees,
    loading: feesLoading,
    fetchFees,
    feeSource,
    isUsingFallback,
    lastGoodDataAge,
    forceRefresh,
  } = useFees();
  const { wallet } = walletContext;
  const [apiError, setApiError] = useState<string>("");

  const [formState, setFormState] = useState<SRC20FormState>({
    toAddress: "",
    token: initialToken || "",
    amt: "",
    fee: 1,
    feeError: "",
    BTCPrice: 0,
    jsonSize: 0,
    apiError: "",
    toAddressError: "",
    tokenError: "",
    amtError: "",
    max: "",
    maxError: "",
    lim: "",
    limError: "",
    dec: "18",
    x: "",
    xError: "",
    tg: "",
    web: "",
    email: "",
    img: "",
    description: "",
    file: null as File | null,
    psbtFees: {
      minerFee: 0,
      estMinerFee: 0, // backward compatibility
      totalDustValue: 0,
      totalFee: 0,
      totalValue: 0, // required by FeeDetails
      hasExactFees: false,
      feeRate: 0,
      effectiveFeeRate: 0, // backward compatibility
      estimatedSize: 0,
    },
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState<
    {
      message: string;
      txid?: string;
    } | null
  >(null);

  // Separate state to track user vs automatic fee changes
  const [userFee, setUserFee] = useState<number | null>(null);
  // Separate state to track BTC price to avoid circular dependency
  const [lastValidBTCPrice, setLastValidBTCPrice] = useState<number>(0);

  // Memoize the fee data to prevent object reference changes
  const memoizedFeeData = useMemo(() => {
    if (!fees) return null;
    return {
      recommendedFee: fees.recommendedFee,
      btcPrice: fees.btcPrice,
    };
  }, [fees?.recommendedFee, fees?.btcPrice]);

  useEffect(() => {
    if (memoizedFeeData && !feesLoading) {
      logger.debug("ui", {
        message: "useSRC20Form: Updating fee and BTCPrice from fee signal",
        data: memoizedFeeData,
        feeSource: feeSource.source,
        isUsingFallback: isUsingFallback,
        lastGoodDataAge: lastGoodDataAge,
      });

      const recommendedFee = Math.round(memoizedFeeData.recommendedFee);
      const currentBtcPrice = memoizedFeeData.btcPrice;

      // Apply component-level fallbacks if needed
      let finalFee = recommendedFee;
      let finalBtcPrice = currentBtcPrice;
      let feeError = "";

      // If fee is invalid or too low, use conservative fallback
      if (recommendedFee <= 0) {
        finalFee = 10; // Conservative 10 sats/vB fallback
        feeError = "Fee estimation unavailable - using conservative rate";
        logger.warn("ui", {
          message: "useSRC20Form: Using conservative fee fallback",
          originalFee: recommendedFee,
          fallbackFee: finalFee,
          feeSource: feeSource.source,
        });
      } else if (isUsingFallback && feeSource.confidence === "low") {
        feeError = "Using estimated fees (network data unavailable)";
      }

      // If BTC price is invalid, keep previous value or use 0
      if (currentBtcPrice <= 0) {
        finalBtcPrice = lastValidBTCPrice > 0 ? lastValidBTCPrice : 0;
        logger.warn("ui", {
          message:
            "useSRC20Form: BTC price unavailable, keeping previous value",
          currentPrice: currentBtcPrice,
          fallbackPrice: finalBtcPrice,
        });
      } else {
        // Update last valid BTC price when we have a valid one
        setLastValidBTCPrice(currentBtcPrice);
      }

      setFormState((prev) => ({
        ...prev,
        fee: userFee !== null ? userFee : finalFee, // Use userFee if set, otherwise use signal fee
        BTCPrice: finalBtcPrice,
        feeError,
      }));

      // Log fallback usage for monitoring
      if (isUsingFallback) {
        logger.info("ui", {
          message: "useSRC20Form: Using fallback fee data",
          source: feeSource.source,
          confidence: feeSource.confidence,
          dataAge: lastGoodDataAge,
          fee: finalFee,
        });
      }
    } else if (!feesLoading && !memoizedFeeData) {
      // Complete fallback when no fee data is available
      logger.warn("ui", {
        message:
          "useSRC20Form: No fee data available, using conservative fallback",
      });

      setFormState((prev) => ({
        ...prev,
        fee: userFee !== null ? userFee : (prev.fee > 0 ? prev.fee : 10), // Keep user fee or existing/fallback
        BTCPrice: prev.BTCPrice > 0 ? prev.BTCPrice : 0,
        feeError: "Fee estimation unavailable - using conservative rate",
      }));
    }
  }, [
    memoizedFeeData,
    feesLoading,
    userFee,
  ]);

  function validateFormState(
    formState: SRC20FormState,
    action: string,
  ): { isValid: boolean; error?: string } {
    // Basic validations
    if (!formState.token.trim()) {
      return { isValid: false, error: "Please enter a ticker name." };
    }
    if (formState.fee <= 0) {
      return { isValid: false, error: "Fee must be greater than 0" };
    }

    // Action-specific validations
    switch (action) {
      case "deploy":
        if (!formState.max || !formState.lim || !formState.dec) {
          return {
            isValid: false,
            error: "Max, limit and decimals are required for deploy",
          };
        }
        try {
          const maxValue = BigInt(formState.max);
          const limValue = BigInt(formState.lim);
          if (limValue > maxValue) {
            return { isValid: false, error: "Limit cannot exceed max supply" };
          }
        } catch {
          return { isValid: false, error: "Invalid max or limit value" };
        }
        break;

      case "transfer":
        if (!formState.toAddress) {
          return { isValid: false, error: "Recipient address is required" };
        }
        if (!formState.amt) {
          return { isValid: false, error: "Amount is required" };
        }
        break;

      case "mint":
        if (!formState.amt) {
          return { isValid: false, error: "Amount is required" };
        }
        break;
    }

    return { isValid: true };
  }

  const validateForm = () => {
    const { isValid, error } = validateFormState(formState, action);
    setApiError(error || "");
    if (!formState.token.trim()) {
      setFormState((prev) => ({ ...prev, tokenError: error || "" }));
    }
    return isValid;
  };

  // Update the effect to use validation
  useEffect(() => {
    const { isValid, error } = validateFormState(formState, action);

    if (!wallet?.address || isSubmitting) return;

    if (!isValid) {
      setFormState((prev) => ({ ...prev, apiError: error || "" }));
      return;
    }

    // Clear any previous errors
    setFormState((prev) => ({ ...prev, apiError: "" }));

    // Prepare transaction only if all validations pass
    SRC20FormController.prepareTx(
      {
        wallet,
        formState,
        action,
        trxType,
        canEstimateFees: () => isValid,
      },
      {
        setFormState,
        logger,
      },
    );

    return () => {
      SRC20FormController.cancelPrepareTx();
    };
  }, [
    wallet?.address,
    userFee, // Use userFee instead of formState.fee to avoid circular dependency
    formState.token,
    formState.amt,
    formState.toAddress,
    action,
    trxType,
    isSubmitting,
  ]);

  const handleInputChange = (e: Event | string, field: string) => {
    const value = typeof e === "string"
      ? e
      : (e.target as HTMLInputElement).value;
    let newValue = value;

    if (field === "token") {
      newValue = value.toUpperCase().slice(0, 5);
      setFormState((prev) => ({
        ...prev,
        [field]: newValue,
        [`${field}Error`]: "",
      }));

      // Only check token existence if we're deploying and have a value
      if (action === "deploy" && newValue) {
        return SRC20FormController.checkTokenExistence(newValue, setFormState);
      }
      return; // Add explicit return for token field
    }

    if (["lim", "max"].includes(field)) {
      newValue = handleIntegerInput(value, field);
    } else if (field === "dec") {
      newValue = handleDecimalInput(value);
    } else if (field === "x") {
      // Handle X (Twitter) field validation
      newValue = handleXFieldInput(value);
    } else if (field === "web") {
      // Handle website field - automatically add https:// if no protocol specified
      newValue = handleWebFieldInput(value);
    }

    setFormState((prev) => ({
      ...prev,
      [field]: newValue,
      [`${field}Error`]: "",
    }));

    return; // Add explicit return for all other cases
  };

  // Add blur handler
  const handleInputBlur = (field: string) => {
    if (["max", "lim"].includes(field)) {
      try {
        const maxValue = BigInt(formState.max || "0");
        const limValue = BigInt(formState.lim || "0");

        if (maxValue > 0n && limValue > maxValue) {
          // Only adjust lim if max is set and lim exceeds it
          setFormState((prev) => ({
            ...prev,
            lim: maxValue.toString(),
            limError:
              "Limit Per Mint cannot exceed Max Circulation. Adjusted to match Max Circulation.",
          }));
        } else if (maxValue > 0n && limValue > 0n) {
          // Clear any errors if values are valid
          setFormState((prev) => ({
            ...prev,
            maxError: "",
            limError: "",
          }));
        }
      } catch {
        // Invalid numbers, handled by handleIntegerInput
      }
    }
  };

  const handleIntegerInput = (value: string, field: string): string => {
    const sanitizedValue = value.replace(/\D/g, "");
    if (sanitizedValue === "") return "";

    try {
      const bigIntValue = BigInt(sanitizedValue);
      const maxUint64 = BigInt("18446744073709551615"); // 2^64 - 1

      if (bigIntValue <= maxUint64) {
        return sanitizedValue;
      } else {
        setFormState((prev) => ({
          ...prev,
          [`${field}Error`]: "Value exceeds maximum allowed (2^64 - 1)",
        }));
        return value;
      }
    } catch {
      return value;
    }
  };

  const handleDecimalInput = (value: string): string => {
    const sanitizedValue = value.replace(/\D/g, "");
    const numValue = parseInt(sanitizedValue, 10);
    if (
      sanitizedValue === "" ||
      (!isNaN(numValue) && numValue >= 0 && numValue <= 18)
    ) {
      return sanitizedValue;
    }
    return formState.dec;
  };

  const handleXFieldInput = (value: string): string => {
    const sanitizedValue = value.trim();
    if (sanitizedValue === "") {
      setFormState((prev) => ({ ...prev, xError: "" }));
      return "";
    }

    // Remove @ symbol if user types it (common mistake)
    const cleanValue = sanitizedValue.replace(/^@/, "");

    // Validate: max 32 chars, alphanumeric and underscore only (matching backend validation)
    if (cleanValue.length > 32) {
      setFormState((prev) => ({
        ...prev,
        xError: "X username must be 32 characters or less",
      }));
      return value;
    }

    if (!/^[a-zA-Z0-9_]*$/.test(cleanValue)) {
      setFormState((prev) => ({
        ...prev,
        xError:
          "X username can only contain letters, numbers, and underscores (no @ symbol needed)",
      }));
      return value;
    }

    setFormState((prev) => ({ ...prev, xError: "" }));
    return cleanValue;
  };

  const handleWebFieldInput = (value: string): string => {
    const trimmedValue = value.trim();
    if (trimmedValue === "") {
      return "";
    }

    // If the URL doesn't start with http:// or https://, prepend https://
    if (!/^https?:\/\//i.test(trimmedValue)) {
      // Check if it looks like a URL (has a domain)
      if (trimmedValue.includes(".") || trimmedValue.includes("localhost")) {
        return `https://${trimmedValue}`;
      }
    }

    return trimmedValue;
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      setApiError("");

      // Check wallet connection first
      if (!wallet?.address || wallet.address === "") {
        logger.error("stamps", {
          message: "Wallet not connected or missing address during submission",
          data: {
            wallet,
            hasAddress: !!wallet?.address,
            isConnected: walletContext.isConnected,
            walletKeys: wallet ? Object.keys(wallet) : [],
            address: wallet?.address,
          },
        });
        setApiError("Wallet address not found. Please reconnect your wallet.");
        setIsSubmitting(false);
        return;
      }

      // Validate deployment before using a cached PSBT or requesting a new one.
      if (action === "deploy" && !validateForm()) return;

      // Validate required fields for the operation
      if (action === "mint" && (!formState.token || formState.token === "")) {
        logger.error("src20-mint", {
          message: "Missing token for mint operation",
          data: { formState, action },
        });
        setApiError("Please select a token to mint.");
        setIsSubmitting(false);
        return;
      }

      if (action === "transfer") {
        if (!formState.token || formState.token === "") {
          logger.error("src20-transfer", {
            message: "Missing token for transfer operation",
            data: { formState, action },
          });
          setApiError("Please select a token to transfer.");
          setIsSubmitting(false);
          return;
        }
        if (!formState.toAddress || formState.toAddress === "") {
          logger.error("src20-transfer", {
            message: "Missing recipient address for transfer operation",
            data: { formState, action },
          });
          setApiError("Please enter a recipient address.");
          setIsSubmitting(false);
          return;
        }
        if (!formState.amt || formState.amt === "") {
          logger.error("src20-transfer", {
            message: "Missing amount for transfer operation",
            data: { formState, action },
          });
          setApiError("Please enter an amount to transfer.");
          setIsSubmitting(false);
          return;
        }
      }

      // Log submission attempt
      logger.debug("stamps", {
        message: "Transaction submission started",
        data: {
          action,
          trxType,
          satsPerVB: formState.fee,
          currentEstimate: formState.psbtFees,
          walletAddress: wallet.address,
        },
      });

      // Use the stored PSBT if available
      if (formState.psbtFees?.hex && formState.psbtFees?.inputsToSign) {
        const walletResult = await walletContext.signPSBT(
          wallet,
          formState.psbtFees.hex,
          formState.psbtFees.inputsToSign,
          true,
        );

        if (walletResult.signed) {
          showSuccess(
            `Transaction Successfully. TXID: ${walletResult.txid}`,
          );
        } else if (walletResult.cancelled) {
          setSubmissionMessage({
            message: "Transaction signing cancelled by user.",
          });
        } else {
          setSubmissionMessage({
            message: `Transaction signing failed: ${walletResult.error}`,
          });
        }

        return walletResult;
      } else {
        // Create new PSBT only if we don't have one
        const requestPayload = {
          sourceAddress: wallet?.address,
          toAddress: action === "transfer"
            ? formState.toAddress
            : wallet?.address,
          satsPerVB: formState.fee,
          trxType,
          op: action,
          tick: formState.token,
          ...(action === "deploy" && {
            max: formState.max,
            lim: formState.lim,
            dec: formState.dec ? parseInt(formState.dec, 10) : 18,
            ...(formState.x && { x: formState.x }),
            ...(formState.tg && { tg: formState.tg }),
            ...(formState.web && { web: formState.web }),
            ...(formState.email && { email: formState.email }),
            ...(formState.img && { img: formState.img }),
            ...(formState.description &&
              { description: formState.description }),
          }),
          ...(["mint", "transfer"].includes(action) && {
            amt: formState.amt,
          }),
        };

        // Debug log the request payload
        const submitDebugNamespace = action === "deploy"
          ? "src20-deploy"
          : action === "mint"
          ? "src20-mint"
          : "src20-transfer";
        logger.debug(submitDebugNamespace, {
          message: "Sending SRC20 create request",
          payload: {
            op: requestPayload.op,
            tick: requestPayload.tick,
            sourceAddress: requestPayload.sourceAddress,
            toAddress: requestPayload.toAddress,
            trxType: requestPayload.trxType,
            hasWalletAddress: !!wallet?.address,
            action: action,
          },
        });

        const response = await axiod.post(
          "/api/v2/src20/create",
          requestPayload,
        );

        // Log the PSBT response
        logger.debug("stamps", {
          message: "Transaction PSBT created",
          data: {
            estimatedSize: response.data.est_tx_size,
            minerFee: response.data.est_miner_fee,
            totalValue: response.data.input_value,
            changeValue: response.data.change_value,
          },
        });

        if (!response.data?.hex) {
          throw new Error("No transaction hex received from server");
        }

        logger.debug("ui", {
          message: "Preparing to sign PSBT",
          hexLength: response.data.hex.length,
          inputsToSignCount: response.data.inputsToSign?.length,
        });

        const walletResult = await walletContext.signPSBT(
          wallet,
          response.data.hex,
          response.data.inputsToSign || [],
          true,
        );

        logger.debug("ui", {
          message: "Wallet signing completed",
          result: walletResult,
        });

        if (walletResult.signed) {
          setSubmissionMessage({
            message: "Transaction broadcasted successfully.",
            txid: walletResult.txid,
          });
        } else if (walletResult.cancelled) {
          setSubmissionMessage({
            message: "Transaction signing cancelled by user.",
          });
        } else {
          setSubmissionMessage({
            message: `Transaction signing failed: ${walletResult.error}`,
          });
        }

        return response.data;
      }
    } catch (unknownError) {
      const error = handleUnknownError(
        unknownError,
        `${action} error occurred`,
      );
      logger.error("ui", {
        message: `${action} error occurred`,
        error: error.message,
        errorDetails: {
          name: error.name,
          stack: error.stack,
        },
        originalError: unknownError,
      });
      const resolvedApiError = error
        ? error.message
        : (error as any).response?.data?.error ||
          "An unexpected error occurred";
      setApiError(resolvedApiError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeFee = useCallback((newFee: number) => {
    setUserFee(newFee); // Track that user manually set the fee
    setFormState((prev) => ({ ...prev, fee: newFee }));
  }, []);

  return {
    formState,
    setFormState,
    handleChangeFee,
    handleInputChange,
    handleSubmit,
    validateForm,
    fetchFees,
    forceRefresh,
    config,
    configLoading,
    configError,
    isSubmitting,
    submissionMessage,
    setApiError,
    apiError,
    handleInputBlur,
    isLoadingFees: feesLoading,
    // Fee source information for UI feedback
    feeSource,
    isUsingFallback,
    lastGoodDataAge,
  };
}
