/**
 * AWS Amplify Storage Service (S3)
 * ============================================================
 * Handles file uploads (avatars, receipts) via Amplify Storage.
 * Uncomment when your S3 bucket is provisioned.
 * ============================================================
 */

// TODO: Uncomment when Amplify is configured
// import { uploadData, getUrl } from 'aws-amplify/storage';

/**
 * Upload an avatar image to S3
 */
export const amplifyUploadAvatar = async (
  userId: string,
  file: File
): Promise<string> => {
  // TODO: Uncomment when Amplify is configured
  // const key = `avatars/${userId}/${Date.now()}-${file.name}`;
  // await uploadData({
  //   key,
  //   data: file,
  //   options: {
  //     contentType: file.type,
  //     accessLevel: 'protected',
  //   },
  // }).result;
  // const urlResult = await getUrl({ key, options: { accessLevel: 'protected' } });
  // return urlResult.url.toString();

  // Fallback: data URL
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
};

/**
 * Upload a receipt image to S3
 */
export const amplifyUploadReceipt = async (
  groupId: string,
  billId: string,
  file: File
): Promise<string> => {
  // TODO: Uncomment when Amplify is configured
  // const key = `receipts/${groupId}/${billId}/${file.name}`;
  // await uploadData({
  //   key,
  //   data: file,
  //   options: { contentType: file.type, accessLevel: 'protected' },
  // }).result;
  // const urlResult = await getUrl({ key, options: { accessLevel: 'protected' } });
  // return urlResult.url.toString();

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
};
