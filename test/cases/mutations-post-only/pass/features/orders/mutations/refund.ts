declare function createServerFn(options?: { method?: string }): object;

export const refundOrder = createServerFn({ method: "POST" });
