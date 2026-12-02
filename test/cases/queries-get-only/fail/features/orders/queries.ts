declare function createServerFn(options?: { method?: string }): object;

export const cancelOrder = createServerFn({ method: "POST" });
