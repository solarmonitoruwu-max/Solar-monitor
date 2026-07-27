const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { env } = require("../../config/env");
const { AppError } = require("../../shared/errors");
const { mapUser } = require("../users/user.mapper");

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const googleLoginSchema = z.object({
  credential: z.string().min(20),
});

class AuthService {
  constructor(repository) {
    this.repository = repository;
  }

  async login(payload) {
    const parsed = loginSchema.parse(payload);
    const user = await this.repository.findByEmail(parsed.email);

    if (!user || !user.role.activo || !(await bcrypt.compare(parsed.password, user.password))) {
      throw new AppError("Credenciales incorrectas", 401);
    }

    return this.createSession(user);
  }

  async googleLogin(payload) {
    if (!env.googleClientId) {
      throw new AppError("El inicio con Google no esta configurado", 503);
    }

    const parsed = googleLoginSchema.parse(payload);
    const googleProfile = await this.verifyGoogleCredential(parsed.credential);
    const normalizedEmail = googleProfile.email.trim().toLowerCase();
    const user = await this.repository.findByEmail(normalizedEmail);
    if (!user) {
      throw new AppError("Tu correo aun no esta autorizado. Solicita acceso al administrador.", 403);
    }

    if (!user.role.activo) {
      throw new AppError("La cuenta no tiene un rol activo", 403);
    }

    return this.createSession(user);
  }

  async me(userId) {
    const user = await this.repository.findById(userId);
    if (!user) throw new AppError("Usuario no encontrado", 404);
    return mapUser(user);
  }

  createSession(user) {
    const token = jwt.sign(
      {
        roleId: user.roleId,
        role: user.role.nombre,
        type: "access",
      },
      env.jwtSecret,
      {
        subject: user.id,
        expiresIn: env.jwtExpiresIn,
      },
    );
    const decoded = jwt.decode(token);

    return {
      token,
      user: mapUser(user),
      expiresAt: new Date(decoded.exp * 1000).toISOString(),
    };
  }

  async verifyGoogleCredential(credential) {
    const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
    let response;

    try {
      response = await fetch(url);
    } catch {
      throw new AppError("No se pudo validar la cuenta de Google", 502);
    }

    if (!response.ok) {
      throw new AppError("La credencial de Google no es valida", 401);
    }

    const profile = await response.json();
    if (profile.aud !== env.googleClientId) {
      throw new AppError("La credencial de Google no pertenece a esta aplicacion", 401);
    }

    if (profile.email_verified !== "true" && profile.email_verified !== true) {
      throw new AppError("El correo de Google no esta verificado", 401);
    }

    if (!profile.email) {
      throw new AppError("Google no envio un correo valido", 401);
    }

    return {
      email: profile.email,
      name: profile.name,
    };
  }
}

module.exports = { AuthService };
