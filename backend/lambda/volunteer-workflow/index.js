
const { randomUUID } = require('crypto');

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');

const {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand,
  QueryCommand,
  PutCommand,
  UpdateCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;
const DONATIONS_TABLE = process.env.DONATIONS_TABLE;
const SHELTER_NEEDS_TABLE = process.env.SHELTER_NEEDS_TABLE;
const CLAIMS_TABLE = process.env.CLAIMS_TABLE;

const response = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const parseBody = (event) => {
  try {
    return JSON.parse(event.body || '{}');
  } catch {
    return null;
  }
};

const unmetQuantity = (need) =>
  Math.max(
    0,
    Number(need.requiredQuantity || 0) -
      Number(need.usableStock || 0) -
      Number(need.reservedQuantity || 0)
  );

function calculateMatchScore(donation, need) {
  if (donation.itemType !== need.itemType) return null;

  const unmet = unmetQuantity(need);
  if (unmet <= 0) return null;

  let score = 40;

  const urgencyScores = {
    HIGH: 30,
    MEDIUM: 20,
    LOW: 10,
  };

  score += urgencyScores[need.urgency] || 0;

  const coverage = Math.min(
    1,
    Number(donation.quantity || 0) / unmet
  );

  score += Math.round(coverage * 15);

  const conditionScores = {
    NEW: 10,
    GENTLY_USED: 7,
    NEEDS_MINOR_REPAIR: 0,
  };

  score += conditionScores[donation.condition] || 0;

  if (Number(donation.usableMonths || 0) >= 3) {
    score += 5;
  } else if (Number(donation.usableMonths || 0) >= 1) {
    score += 2;
  }

  return {
    score,
    unmetQuantity: unmet,
    suggestedQuantity: Math.min(
      Number(donation.quantity || 0),
      unmet
    ),
  };
}

exports.handler = async (event) => {
  try {
    const userId =
      event.requestContext?.authorizer?.jwt?.claims?.sub;

    if (!userId) {
      return response(401, { message: 'Unauthorized.' });
    }

    const profileResult = await dynamoDB.send(
      new GetCommand({
        TableName: USERS_TABLE,
        Key: { userId },
      })
    );

    const volunteer = profileResult.Item;

    if (
      !volunteer ||
      volunteer.role !== 'VOLUNTEER' ||
      volunteer.approvalStatus !== 'ACTIVE'
    ) {
      return response(403, {
        message: 'Approved volunteer access required.',
      });
    }

    const method = event.requestContext?.http?.method;
    const routeKey = event.routeKey;

    // =====================================================
    // GET AVAILABLE DONATIONS AND SMART SHELTER MATCHES
    // =====================================================

    if (
      method === 'GET' &&
      routeKey === 'GET /volunteer/opportunities'
    ) {
      const [donationResult, needResult] = await Promise.all([
        dynamoDB.send(
          new ScanCommand({
            TableName: DONATIONS_TABLE,
            FilterExpression:
              'donationStatus = :available AND qualityStatus = :approved AND quantity > :zero',
            ExpressionAttributeValues: {
              ':available': 'AVAILABLE',
              ':approved': 'APPROVED',
              ':zero': 0,
            },
          })
        ),

        dynamoDB.send(
          new ScanCommand({
            TableName: SHELTER_NEEDS_TABLE,
          })
        ),
      ]);

      const donations = donationResult.Items || [];
      const needs = needResult.Items || [];

      const opportunities = donations.map((donation) => {
        const matches = needs
          .map((need) => {
            const match = calculateMatchScore(donation, need);

            if (!match) return null;

            return {
              shelterId: need.shelterId,
              needId: need.needId,
              itemType: need.itemType,
              recipientGroup: need.recipientGroup,
              urgency: need.urgency,
              unmetQuantity: match.unmetQuantity,
              suggestedQuantity: match.suggestedQuantity,
              score: match.score,
            };
          })
          .filter(Boolean)
          .sort((a, b) => b.score - a.score);

        return {
          donationId: donation.donationId,
          itemType: donation.itemType,
          description: donation.description,
          quantity: donation.quantity,
          condition: donation.condition,
          usableMonths: donation.usableMonths,
          pickupAddress: donation.pickupAddress,
          donorName: donation.donorName,
          matches,
        };
      });

      return response(200, { opportunities });
    }

    // =====================================================
    // GET THIS VOLUNTEER'S CLAIMS
    // =====================================================

    if (
      method === 'GET' &&
      routeKey === 'GET /volunteer/claims'
    ) {
      const result = await dynamoDB.send(
        new QueryCommand({
          TableName: CLAIMS_TABLE,
          IndexName: 'VolunteerClaimsIndex',
          KeyConditionExpression: 'volunteerId = :volunteerId',
          ExpressionAttributeValues: {
            ':volunteerId': userId,
          },
          ScanIndexForward: false,
        })
      );

      return response(200, {
        claims: result.Items || [],
      });
    }

    // =====================================================
    // CLAIM PART OF A DONATION
    // =====================================================

    if (
      method === 'POST' &&
      routeKey === 'POST /volunteer/claims'
    ) {
      const body = parseBody(event);

      if (!body) {
        return response(400, { message: 'Invalid JSON body.' });
      }

      const { donationId, shelterId, needId } = body;

      if (
        typeof donationId !== 'string' ||
        !donationId.trim() ||
        typeof shelterId !== 'string' ||
        !shelterId.trim() ||
        typeof needId !== 'string' ||
        !needId.trim()
      ) {
        return response(400, {
          message: 'Donation, shelter and need IDs are required.',
        });
      }

      const [donationResult, needResult] = await Promise.all([
        dynamoDB.send(
          new GetCommand({
            TableName: DONATIONS_TABLE,
            Key: { donationId },
          })
        ),

        dynamoDB.send(
          new GetCommand({
            TableName: SHELTER_NEEDS_TABLE,
            Key: { shelterId, needId },
          })
        ),
      ]);

      const donation = donationResult.Item;
      const need = needResult.Item;

      if (
        !donation ||
        donation.donationStatus !== 'AVAILABLE' ||
        donation.qualityStatus !== 'APPROVED' ||
        !Number.isInteger(donation.quantity) ||
        donation.quantity <= 0
      ) {
        return response(409, {
          message: 'This donation is no longer available.',
        });
      }

      if (!need || need.itemType !== donation.itemType) {
        return response(409, {
          message: 'The selected shelter requirement is unavailable.',
        });
      }

      const currentReserved = Number(need.reservedQuantity || 0);
      const currentStock = Number(need.usableStock || 0);
      const required = Number(need.requiredQuantity || 0);

      const unmet = Math.max(
        0,
        required - currentStock - currentReserved
      );

      if (unmet <= 0) {
        return response(409, {
          message: 'This shelter requirement has already been fulfilled.',
        });
      }

      // Allocate only what this shelter currently needs.
      const allocatedQuantity = Math.min(
        donation.quantity,
        unmet
      );

      const remainingDonationQuantity =
        donation.quantity - allocatedQuantity;

      const newDonationStatus =
        remainingDonationQuantity > 0 ? 'AVAILABLE' : 'CLAIMED';

      const claimId = randomUUID();
      const now = new Date().toISOString();

      const claim = {
        claimId,
        donationId,
        itemType: donation.itemType,
        quantity: allocatedQuantity,
        donorName: donation.donorName,
        pickupAddress: donation.pickupAddress,
        volunteerId: userId,
        shelterId,
        needId,
        status: 'CLAIMED',
        claimedAt: now,
        updatedAt: now,
      };

      // Atomically:
      // 1. Reduce available donation quantity.
      // 2. Reserve the required shelter quantity.
      // 3. Create the volunteer claim.
      //
      // Snapshot conditions prevent stale reads from overwriting
      // changes made by another volunteer.

      await dynamoDB.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: DONATIONS_TABLE,
                Key: { donationId },
                UpdateExpression:
                  'SET quantity = :remaining, donationStatus = :newStatus, updatedAt = :now',
                ConditionExpression:
                  'donationStatus = :available AND qualityStatus = :approved AND quantity = :originalQuantity',
                ExpressionAttributeValues: {
                  ':remaining': remainingDonationQuantity,
                  ':newStatus': newDonationStatus,
                  ':now': now,
                  ':available': 'AVAILABLE',
                  ':approved': 'APPROVED',
                  ':originalQuantity': donation.quantity,
                },
              },
            },
            {
              Update: {
                TableName: SHELTER_NEEDS_TABLE,
                Key: { shelterId, needId },
                UpdateExpression:
                  'SET reservedQuantity = :newReserved, updatedAt = :now',
                ConditionExpression:
                  'requiredQuantity = :required AND usableStock = :stock AND reservedQuantity = :oldReserved',
                ExpressionAttributeValues: {
                  ':newReserved': currentReserved + allocatedQuantity,
                  ':oldReserved': currentReserved,
                  ':required': required,
                  ':stock': currentStock,
                  ':now': now,
                },
              },
            },
            {
              Put: {
                TableName: CLAIMS_TABLE,
                Item: claim,
                ConditionExpression:
                  'attribute_not_exists(claimId)',
              },
            },
          ],
        })
      );

      return response(201, {
        message: `${allocatedQuantity} ${donation.itemType.replaceAll('_', ' ').toLowerCase()} item(s) allocated successfully. ${
          remainingDonationQuantity > 0
            ? `${remainingDonationQuantity} item(s) remain available.`
            : 'The donation is fully allocated.'
        }`,
        claim,
        allocatedQuantity,
        remainingDonationQuantity,
        donationStatus: newDonationStatus,
      });
    }

    // =====================================================
    // UPDATE PICKUP / DELIVERY STATUS
    // =====================================================

    if (
      method === 'PATCH' &&
      routeKey === 'PATCH /volunteer/claims'
    ) {
      const body = parseBody(event);

      if (!body) {
        return response(400, { message: 'Invalid JSON body.' });
      }

      const { claimId, status } = body;

      if (
        typeof claimId !== 'string' ||
        !claimId.trim() ||
        !['PICKED_UP', 'DELIVERED'].includes(status)
      ) {
        return response(400, {
          message: 'Valid claimId and status are required.',
        });
      }

      const claimResult = await dynamoDB.send(
        new GetCommand({
          TableName: CLAIMS_TABLE,
          Key: { claimId },
        })
      );

      const claim = claimResult.Item;

      if (!claim || claim.volunteerId !== userId) {
        return response(404, {
          message: 'Claim not found.',
        });
      }

      const allowedTransitions = {
        CLAIMED: ['PICKED_UP'],
        PICKED_UP: ['DELIVERED'],
      };

      if (!allowedTransitions[claim.status]?.includes(status)) {
        return response(409, {
          message: 'Invalid claim status transition.',
        });
      }

      const now = new Date().toISOString();

      // Picking up changes only the claim status.
      if (status === 'PICKED_UP') {
        await dynamoDB.send(
          new UpdateCommand({
            TableName: CLAIMS_TABLE,
            Key: { claimId },
            UpdateExpression:
              'SET #status = :newStatus, updatedAt = :now',
            ConditionExpression:
              'volunteerId = :volunteer AND #status = :oldStatus',
            ExpressionAttributeNames: {
              '#status': 'status',
            },
            ExpressionAttributeValues: {
              ':newStatus': status,
              ':oldStatus': 'CLAIMED',
              ':volunteer': userId,
              ':now': now,
            },
          })
        );

        return response(200, {
          message: 'Donation marked as picked up.',
          claimId,
          status,
        });
      }

      // Delivery completes the shelter inventory reservation.
      const needResult = await dynamoDB.send(
        new GetCommand({
          TableName: SHELTER_NEEDS_TABLE,
          Key: {
            shelterId: claim.shelterId,
            needId: claim.needId,
          },
        })
      );

      const need = needResult.Item;

      if (!need) {
        return response(409, {
          message: 'Shelter requirement could not be found.',
        });
      }

      const oldReserved = Number(need.reservedQuantity || 0);
      const oldStock = Number(need.usableStock || 0);
      const quantity = Number(claim.quantity || 0);

      if (quantity <= 0 || oldReserved < quantity) {
        return response(409, {
          message: 'Shelter reservation is inconsistent. Contact admin.',
        });
      }

      await dynamoDB.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: CLAIMS_TABLE,
                Key: { claimId },
                UpdateExpression:
                  'SET #status = :delivered, updatedAt = :now',
                ConditionExpression:
                  'volunteerId = :volunteer AND #status = :pickedUp',
                ExpressionAttributeNames: {
                  '#status': 'status',
                },
                ExpressionAttributeValues: {
                  ':delivered': 'DELIVERED',
                  ':pickedUp': 'PICKED_UP',
                  ':volunteer': userId,
                  ':now': now,
                },
              },
            },
            {
              Update: {
                TableName: SHELTER_NEEDS_TABLE,
                Key: {
                  shelterId: claim.shelterId,
                  needId: claim.needId,
                },
                UpdateExpression:
                  'SET reservedQuantity = :newReserved, usableStock = :newStock, updatedAt = :now',
                ConditionExpression:
                  'reservedQuantity = :oldReserved AND usableStock = :oldStock',
                ExpressionAttributeValues: {
                  ':newReserved': oldReserved - quantity,
                  ':newStock': oldStock + quantity,
                  ':oldReserved': oldReserved,
                  ':oldStock': oldStock,
                  ':now': now,
                },
              },
            },
          ],
        })
      );

      return response(200, {
        message: `${quantity} item(s) delivered successfully. Shelter inventory updated.`,
        claimId,
        status: 'DELIVERED',
        deliveredQuantity: quantity,
      });
    }

    return response(404, { message: 'Route not found.' });

  } catch (error) {
    console.error('Volunteer workflow error:', error);

    if (
      error.name === 'TransactionCanceledException' ||
      error.name === 'ConditionalCheckFailedException'
    ) {
      return response(409, {
        message:
          'The donation or shelter requirement changed. Refresh and try again.',
      });
    }

    return response(500, {
      message: 'Unable to process volunteer request.',
    });
  }
};
