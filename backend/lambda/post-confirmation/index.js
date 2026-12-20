
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;

const allowedRoles = ['donor', 'shelter', 'volunteer'];

const requiredString = (value, field, maxLength = 200) => {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.trim().length > maxLength
  ) {
    throw new Error(`Invalid or missing field: ${field}`);
  }

  return value.trim();
};

exports.handler = async (event) => {
  console.log('Post-confirmation trigger:', event.triggerSource);

  // Only process normal email-confirmed registrations.
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') {
    return event;
  }

  if (!USERS_TABLE) {
    throw new Error('USERS_TABLE environment variable is missing.');
  }

  const attributes = event.request.userAttributes || {};
  const metadata = event.request.clientMetadata || {};

  // Cognito provides the trusted user identity.
  const userId = requiredString(attributes.sub, 'Cognito sub');
  const email = requiredString(attributes.email, 'email', 254);
  const fullName = requiredString(attributes.name, 'name');
  const phone = requiredString(attributes.phone_number, 'phone_number', 20);

  // Client metadata is untrusted, so validate it before using it.
  if (!metadata.profile) {
    throw new Error('Registration profile metadata is missing.');
  }

  let profile;

  try {
    profile = JSON.parse(metadata.profile);
  } catch {
    throw new Error('Registration profile metadata is invalid.');
  }

  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('Registration profile must be an object.');
  }

  const role = requiredString(profile.role, 'role').toLowerCase();

  if (!allowedRoles.includes(role)) {
    throw new Error('Invalid registration role.');
  }

  const address = {
    addressLine: requiredString(profile.addressLine, 'addressLine'),
    locality: requiredString(profile.locality, 'locality'),
    city: requiredString(profile.city, 'city'),
    state: requiredString(profile.state, 'state'),
    pinCode: requiredString(profile.pinCode, 'pinCode', 6),
    country: 'India',
  };

  if (!/^[0-9]{6}$/.test(address.pinCode)) {
    throw new Error('Invalid PIN code.');
  }

  const now = new Date().toISOString();

  const approvalStatus = role === 'donor' ? 'ACTIVE' : 'PENDING';

  const userProfile = {
    userId,
    email,
    fullName,
    phone,
    role: role.toUpperCase(),
    approvalStatus,
    roleApproval: `${role.toUpperCase()}#${approvalStatus}`,
    address,
    createdAt: now,
    updatedAt: now,
  };

  if (role === 'shelter') {
    userProfile.organizationName = requiredString(
      profile.organizationName,
      'organizationName'
    );

    const capacity = Number(profile.capacity);

    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      throw new Error('Invalid shelter capacity.');
    }

    userProfile.capacity = capacity;
  }

  if (role === 'volunteer') {
    const availability = requiredString(
      profile.availability,
      'availability'
    );

    if (!['weekdays', 'weekends', 'both'].includes(availability)) {
      throw new Error('Invalid volunteer availability.');
    }

    userProfile.availability = availability;
  }

  try {
    await dynamoDB.send(
      new PutCommand({
        TableName: USERS_TABLE,
        Item: userProfile,
        ConditionExpression: 'attribute_not_exists(userId)',
      })
    );

    console.log('User profile created:', userId);
  } catch (error) {
    // A retry must not create a duplicate user profile.
    if (error.name === 'ConditionalCheckFailedException') {
      console.log('User profile already exists:', userId);
      return event;
    }

    console.error('Failed to create user profile:', error);
    throw error;
  }

  return event;
};
