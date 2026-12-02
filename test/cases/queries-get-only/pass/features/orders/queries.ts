declare function createServerFn(options?: { method?: string }): object;

export const listOrders = createServerFn();
export const getOrder = createServerFn({ method: 'GET' });
