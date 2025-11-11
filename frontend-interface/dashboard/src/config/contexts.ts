import { createContext } from 'react';

export const AuthContext = createContext({ token: null }) as React.Context<IAuthContext>;
AuthContext.displayName = "AuthContext";
