/* ===== CONNECT WALLET MODAL COMPONENT ===== */
import { showConnectWalletModal } from "$client/wallet/wallet.ts";
import { useModalLayer } from "$islands/modal/states.ts";
import { ModalBase } from "$layout";
import { logger } from "$lib/utils/logger.ts";
import type { ConnectWalletModalProps } from "$types/ui.d.ts";

/* ===== TYPES ===== */

/* ===== COMPONENT ===== */
export const ConnectWalletModal = ({
  connectors,
  onClose,
}: ConnectWalletModalProps) => {
  const { containerId } = useModalLayer();

  /* ===== EVENT HANDLERS ===== */
  const handleModalClose = () => {
    logger.debug("ui", {
      message: "Connect wallet modal closing",
      component: "ConnectWalletModal",
    });

    // First trigger the animation
    const modalContainer = document.getElementById(containerId);
    if (modalContainer) {
      modalContainer.classList.add("out");
    }

    // Then wait for animation to complete before closing
    setTimeout(() => {
      showConnectWalletModal.value = false;
      onClose?.();
    }, 600); // matches --animation-cleanup-delay from modal.css
  };

  /* ===== RENDER ===== */
  return (
    <ModalBase
      title="CONNECT"
      subtitle="YOUR WALLET"
      onClose={handleModalClose}
      className="w-[340px] mobile-sm:w-[360px] mobile-lg:w-[380px] tablet-sm:w-[640px]"
    >
      {/* ===== WALLET PROVIDERS GRID ===== */}
      <div class="grid grid-cols-1 tablet-sm:grid-cols-2 gap-3 items-center">
        {connectors}
      </div>
    </ModalBase>
  );
};
