/** Body of POST /auth/login */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Response of GET /auth/me (only the fields this app uses). */
export interface CurrentUser {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  image: string;
}

/** Response of POST /auth/login */
export interface LoginResponse extends CurrentUser {
  accessToken: string;
  refreshToken: string;
}
