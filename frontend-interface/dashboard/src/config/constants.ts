export const basepath = process.env.NODE_ENV === "development" ? '' : "/dashboard";
export const apiBasepath = process.env.NODE_ENV === "development" ? "http://localhost:61815": '';
export const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const numberFormat = new Intl.NumberFormat('en-US', { style: 'decimal' });
export const dateFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
});
