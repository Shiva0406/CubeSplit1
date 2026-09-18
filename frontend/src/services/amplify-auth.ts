/**
 * AWS Amplify Auth Service
 * ============================================================
 * Drop-in replacement for the mock auth in api.ts.
 * Uncomment the Amplify imports and remove mock logic when ready.
 * ============================================================
 */

// TODO: Uncomment when Amplify is configured
// import { signIn, signUp, signOut, getCurrentUser, fetchUserAttributes } from 'aws-amplify/auth';

import type { User } from '@/services/api';

/**
 * Sign up with Amplify Cognito
 */
export const amplifySignup = async (
  email: string,
  password: string,
  name: string
): Promise<{ user: User }> => {
  // TODO: Uncomment when Amplify is configured
  // const { userId } = await signUp({
  //   username: email,
  //   password,
  //   options: { userAttributes: { email, name } },
  // });
  // return { user: { id: userId, email, name } };

  throw new Error('Amplify not configured. Set up amplify.ts first.');
};

/**
 * Sign in with Amplify Cognito
 */
export const amplifyLogin = async (
  email: string,
  password: string
): Promise<{ user: User }> => {
  // TODO: Uncomment when Amplify is configured
  // const { isSignedIn } = await signIn({ username: email, password });
  // if (!isSignedIn) throw new Error('Sign in failed');
  // const attrs = await fetchUserAttributes();
  // return {
  //   user: {
  //     id: attrs.sub || '',
  //     email: attrs.email || email,
  //     name: attrs.name || '',
  //     avatar: attrs.picture,
  //   },
  // };

  throw new Error('Amplify not configured. Set up amplify.ts first.');
};

/**
 * Sign out with Amplify Cognito
 */
export const amplifyLogout = async (): Promise<void> => {
  // TODO: Uncomment when Amplify is configured
  // await signOut();
};

/**
 * Get current authenticated user from Amplify
 */
export const amplifyGetCurrentUser = async (): Promise<User | null> => {
  // TODO: Uncomment when Amplify is configured
  // try {
  //   const user = await getCurrentUser();
  //   const attrs = await fetchUserAttributes();
  //   return {
  //     id: user.userId,
  //     email: attrs.email || '',
  //     name: attrs.name || '',
  //     avatar: attrs.picture,
  //   };
  // } catch {
  //   return null;
  // }

  return null;
};

/**
 * Sign in with Google via Amplify Cognito Hosted UI
 */
export const amplifyGoogleSignIn = async (): Promise<void> => {
  // TODO: Uncomment when Amplify is configured
  // await signInWithRedirect({ provider: 'Google' });
};
