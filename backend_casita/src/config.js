export const JWT_SECRET = process.env.JWT_SECRET;
export const ADMIN_USER = process.env.ADMIN_USER;
export const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
export const IS_PROD = process.env.NODE_ENV === "production";

for (const [nombre, valor] of Object.entries({ JWT_SECRET, ADMIN_USER, ADMIN_PASSWORD_HASH })) {
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
}