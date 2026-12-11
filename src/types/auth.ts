export type LocalAuthUser = {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
};

export type LocalAuthSession = {
  email: string;
  loggedInAt: number;
};
