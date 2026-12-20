
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;

exports.handler = async (event) => {
  try {
    const userId =
      event.requestContext?.authorizer?.jwt?.claims?.sub;

    if (!userId) {
      return {
        statusCode: 401,
        body: JSON.stringify({ message: 'Unauthorized' }),
      };
    }

    const result = await dynamoDB.send(
      new GetCommand({
        TableName: USERS_TABLE,
        Key: { userId },
      })
    );

    if (!result.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ message: 'User profile not found' }),
      };
    }

    const profile = result.Item;

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: profile.userId,
        fullName: profile.fullName,
        email: profile.email,
        role: profile.role,
        approvalStatus: profile.approvalStatus,
        address: profile.address,
        organizationName: profile.organizationName,
        capacity: profile.capacity,
        availability: profile.availability,
      }),
    };
  } catch (error) {
    console.error('Get profile error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Unable to retrieve user profile',
      }),
    };
  }
};
