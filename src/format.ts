export const stamp = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
export const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);
