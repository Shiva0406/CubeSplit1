/**
 * AWS Amplify API Service (AppSync GraphQL)
 * ============================================================
 * Structured for Amplify DataStore / GraphQL integration.
 * Uncomment when your Amplify backend is provisioned.
 * ============================================================
 */

// TODO: Uncomment when Amplify is configured
// import { generateClient } from 'aws-amplify/api';
// const client = generateClient();

import type { Group, Member, Bill } from '@/types/splittoes';

/**
 * Fetch all groups for the current user via AppSync
 */
export const amplifyFetchGroups = async (): Promise<Group[]> => {
  // TODO: Replace with GraphQL query
  // const result = await client.graphql({
  //   query: listGroups,
  //   authMode: 'userPool',
  // });
  // return result.data.listGroups.items;

  return [];
};

/**
 * Create a group via AppSync mutation
 */
export const amplifyCreateGroup = async (name: string): Promise<Group> => {
  // TODO: Replace with GraphQL mutation
  // const result = await client.graphql({
  //   query: createGroup,
  //   variables: { input: { name } },
  //   authMode: 'userPool',
  // });
  // return result.data.createGroup;

  return { id: crypto.randomUUID(), name, members: {}, bills: {} };
};

/**
 * Add a member to a group via AppSync
 */
export const amplifyAddMember = async (
  groupId: string,
  member: Omit<Member, 'id'>
): Promise<Member> => {
  // TODO: Replace with GraphQL mutation
  // const result = await client.graphql({
  //   query: createMember,
  //   variables: { input: { groupId, ...member } },
  //   authMode: 'userPool',
  // });
  // return result.data.createMember;

  return { id: crypto.randomUUID(), ...member };
};

/**
 * Create an expense/bill via AppSync
 */
export const amplifyCreateBill = async (
  groupId: string,
  bill: Omit<Bill, 'id'>
): Promise<Bill> => {
  // TODO: Replace with GraphQL mutation
  // const result = await client.graphql({
  //   query: createExpense,
  //   variables: { input: { groupId, ...bill } },
  //   authMode: 'userPool',
  // });
  // return result.data.createExpense;

  return { id: crypto.randomUUID(), ...bill };
};

/**
 * Delete a group via AppSync
 */
export const amplifyDeleteGroup = async (groupId: string): Promise<void> => {
  // TODO: Replace with GraphQL mutation
  // await client.graphql({
  //   query: deleteGroup,
  //   variables: { input: { id: groupId } },
  //   authMode: 'userPool',
  // });
};
