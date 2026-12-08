import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
} from "amazon-cognito-identity-js";

const poolData = {
  UserPoolId: import.meta.env.VITE_USER_POOL_ID,
  ClientId: import.meta.env.VITE_CLIENT_ID,
};

const userPool = new CognitoUserPool(poolData);

// Guarda temporalmente la instancia del usuario invitado mientras define su nueva clave
let pendingCognitoUser = null;

function parseJwt(token) {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return JSON.parse(jsonPayload);
}

function buildSessionData(session) {
  const idToken = session.getIdToken().getJwtToken();
  const claims = parseJwt(idToken);
  return {
    idToken,
    email: claims.email,
    tenantId: claims["custom:tenant_id"],
    role: claims["custom:role"] || "STAFF",
  };
}

export function signUpTenant(email, password) {
  return new Promise((resolve, reject) => {
    userPool.signUp(email, password, [], null, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
}

export function confirmSignUp(email, code) {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({ Username: email, Pool: userPool });
    cognitoUser.confirmRegistration(code, true, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
}

export function signInUser(email, password) {
  return new Promise((resolve, reject) => {
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });
    const cognitoUser = new CognitoUser({ Username: email, Pool: userPool });

    cognitoUser.authenticateUser(authDetails, {
      onSuccess: (session) => {
        pendingCognitoUser = null;
        resolve(buildSessionData(session));
      },
      onFailure: (err) => reject(err),
      newPasswordRequired: () => {
        pendingCognitoUser = cognitoUser;
        reject({ code: "NEW_PASSWORD_REQUIRED" });
      },
    });
  });
}

export function completeNewPassword(newPassword) {
  return new Promise((resolve, reject) => {
    if (!pendingCognitoUser) {
      return reject(new Error("No hay una sesión pendiente de cambio de contraseña."));
    }

    pendingCognitoUser.completeNewPasswordChallenge(
      newPassword,
      {},
      {
        onSuccess: (session) => {
          pendingCognitoUser = null;
          resolve(buildSessionData(session));
        },
        onFailure: (err) => reject(err),
      }
    );
  });
}

export function getCurrentSession() {
  return new Promise((resolve) => {
    const cognitoUser = userPool.getCurrentUser();
    if (!cognitoUser) return resolve(null);

    cognitoUser.getSession((err, session) => {
      if (err || !session.isValid()) return resolve(null);
      resolve(buildSessionData(session));
    });
  });
}

export function signOutUser() {
  const cognitoUser = userPool.getCurrentUser();
  if (cognitoUser) {
    cognitoUser.signOut();
  }
}