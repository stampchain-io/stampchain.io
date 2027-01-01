// Observe the real form hook without replacing its input or submission logic.
import { useSRC20Form as useRealForm } from "../../../client/hooks/useSRC20Form.ts";

export let form: ReturnType<typeof useRealForm>;
export function useSRC20Form(...args: Parameters<typeof useRealForm>) {
  form = useRealForm(...args);
  return form;
}

export const estimation = { calls: 0 };
export function useTransactionConstructionService() {
  return {
    getBestEstimate: () => null,
    estimateExact: () => {
      estimation.calls++;
      return Promise.resolve(null);
    },
  };
}
