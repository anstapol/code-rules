declare function createServerFn(options?: { method?: string }): object;

export const listOrders = createServerFn({ method: 'GET' });
