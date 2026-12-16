export const JWT_SECRET = process.env.JWT_SECRET;
export const IS_PROD = process.env.NODE_ENV === "production";

// Solo se usan para crear el usuario inicial la primera vez (y para recuperar el acceso)
export const ADMIN_USER = process.env.ADMIN_USER;
export const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;

if (!JWT_SECRET) throw new Error("Falta la variable de entorno JWT_SECRET");