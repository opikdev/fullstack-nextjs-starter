'use server';

import * as data from './data';
import { passwordSchema } from './schema';

export interface DeleteAccountState {
  deleted?: boolean;
  message?: string;
}

const messages = {
  'wrong-password': 'That password is wrong.',
  'too-many': 'Too many attempts. Wait 15 minutes, then try again.',
};

export async function deleteAccount(
  _: DeleteAccountState,
  form: FormData,
): Promise<DeleteAccountState> {
  const password = passwordSchema.safeParse(form.get('password'));
  if (!password.success) return { message: 'Enter your password.' };
  const result = await data.deleteAccount(password.data);
  return result === 'deleted' ? { deleted: true } : { message: messages[result] };
}
