
const { randomUUID } = require('crypto');

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');

const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;
const DONATIONS_TABLE = process.env.DONATIONS_TABLE;

const ITEM_TYPES = [
  'BLANKET',
  'SWEATER',
  'JACKET',
  'MUFFLER',
  'WINTER_CAP',
  'SOCKS',
  'GLOVES',
  'THERMAL_TOP',
  'THERMAL_BOTTOM',
  'WARM_SHIRT',
  'WARM_PANTS',
  'FLOOR_MAT',
  'OTHER',
];

const CONDITIONS = [
  'NEW',
  'GENTLY_USED',
  'NEEDS_MINOR_REPAIR',
];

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

const response = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  try {
    const userId =
      event.requestContext?.authorizer?.jwt?.claims?.sub;

    if (!userId) {
      return response(401, { message: 'Unauthorized.' });
    }

    // Verify donor identity and account status.
    const userResult = await dynamoDB.send(
      new GetCommand({
        TableName: USERS_TABLE,
        Key: { userId },
      })
    );

    const donor = userResult.Item;

    if (
      !donor ||
      donor.role !== 'DONOR' ||
      donor.approvalStatus !== 'ACTIVE'
    ) {
      return response(403, {
        message: 'Only active donor accounts can submit donations.',
      });
    }

    let body;

    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return response(400, { message: 'Invalid JSON body.' });
    }

    const itemType = requiredString(body.itemType, 'itemType').toUpperCase();
    const condition = requiredString(body.condition, 'condition').toUpperCase();

    if (!ITEM_TYPES.includes(itemType)) {
      return response(400, { message: 'Invalid donation item type.' });
    }

    if (!CONDITIONS.includes(condition)) {
      return response(400, { message: 'Invalid item condition.' });
    }

    const quantity = Number(body.quantity);

    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000) {
      return response(400, {
        message: 'Quantity must be a whole number between 1 and 10000.',
      });
    }

    const usableMonths = Number(body.usableMonths);

    if (
      !Number.isFinite(usableMonths) ||
      usableMonths < 1 ||
      usableMonths > 120
    ) {
      return response(400, {
        message: 'Estimated usable lifespan must be between 1 and 120 months.',
      });
    }

    const pickupAddress = {
      addressLine: requiredString(body.pickupAddress?.addressLine, 'addressLine'),
      locality: requiredString(body.pickupAddress?.locality, 'locality'),
      city: requiredString(body.pickupAddress?.city, 'city'),
      state: requiredString(body.pickupAddress?.state, 'state'),
      pinCode: requiredString(body.pickupAddress?.pinCode, 'pinCode', 6),
      country: 'India',
    };

    if (!/^[0-9]{6}$/.test(pickupAddress.pinCode)) {
      return response(400, { message: 'Invalid PIN code.' });
    }

    let description = '';

    if (itemType === 'OTHER') {
      description = requiredString(body.description, 'description');
    } else if (body.description !== undefined) {
      description = String(body.description).trim().slice(0, 500);
    }

    const now = new Date().toISOString();

    const donation = {
      donationId: randomUUID(),
      donorId: userId,
      donorName: donor.fullName,
      itemType,
      description,
      quantity,
      condition,
      usableMonths,
      pickupAddress,
      qualityStatus: 'PENDING_REVIEW',
      donationStatus: 'PENDING_REVIEW',
      createdAt: now,
      updatedAt: now,
    };

    await dynamoDB.send(
      new PutCommand({
        TableName: DONATIONS_TABLE,
        Item: donation,
        ConditionExpression: 'attribute_not_exists(donationId)',
      })
    );

    return response(201, {
      message: 'Donation submitted successfully and is awaiting quality review.',
      donation,
    });

  } catch (error) {
    console.error('Create donation error:', error);

    if (error.message?.startsWith('Invalid or missing field:')) {
      return response(400, { message: error.message });
    }

    return response(500, {
      message: 'Unable to submit donation. Please try again.',
    });
  }
};
