// Cookie que lembra, neste aparelho, qual cartão o cliente tem em cada loja.
export const customerCookie = (merchantId: string) => `selo_c_${merchantId.replace(/-/g, "")}`;
