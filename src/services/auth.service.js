export class AuthService {
  constructor(usersService, tokenService) {
    this.users = usersService;
    this.tokens = tokenService;
  }

  async #session(user) {
    const refresh = await this.tokens.issueRefreshToken(user.id);
    return { user, accessToken: this.tokens.signAccessToken(user), refresh };
  }

  async register(data) {
    return this.#session(await this.users.create(data));
  }

  async login(email, password) {
    return this.#session(await this.users.verifyCredentials(email, password));
  }

  async loginWithGithub(profile) {
    return this.#session(await this.users.findOrCreateFromGithub(profile));
  }

  async refresh(refreshToken) {
    const { userId, refresh } = await this.tokens.rotateRefreshToken(refreshToken);
    const user = await this.users.getById(userId);
    return { user, accessToken: this.tokens.signAccessToken(user), refresh };
  }

  async logout(refreshToken, accessToken) {
    await this.tokens.revokeRefreshToken(refreshToken);

    if (accessToken) {
      await this.tokens.denyAccessToken(accessToken);
    }
  }

  async changePassword(userId, currentPassword, newPassword) {
    await this.users.changePassword(userId, currentPassword, newPassword);
    await this.tokens.revokeAllForUser(userId);
  }
}
