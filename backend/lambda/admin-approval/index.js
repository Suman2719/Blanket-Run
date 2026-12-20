
const { randomUUID } = require('crypto');

const {
  DynamoDBClient,
} = require('@aws-sdk/client-dynamodb');

const {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
  PutCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;
const DONATIONS_TABLE = process.env.DONATIONS_TABLE;
const SHELTER_NEEDS_TABLE = process.env.SHELTER_NEEDS_TABLE;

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
      return response(401, { message: 'Unauthorized' });
    }

    const method = event.requestContext?.http?.method;
    const routeKey = event.routeKey;

    // Identify the route category from the HTTP API route key.
    const isAdminRoute = routeKey?.includes(' /admin/');
    const isShelterRoute = routeKey?.includes(' /shelter/');

    // Retrieve the authenticated user's trusted profile.
    const profileResult = await dynamoDB.send(
      new GetCommand({
        TableName: USERS_TABLE,
        Key: { userId },
      })
    );

    const profile = profileResult.Item;

    if (!profile || profile.approvalStatus !== 'ACTIVE') {
      return response(403, {
        message: 'Active account required.',
      });
    }

    // Admin routes are accessible only to active administrators.
    if (isAdminRoute && profile.role !== 'ADMIN') {
      return response(403, {
        message: 'Administrator access required.',
      });
    }

    // Shelter routes are accessible only to active shelters.
    if (isShelterRoute && profile.role !== 'SHELTER') {
      return response(403, {
        message: 'Approved shelter access required.',
      });
    }

    if (!isAdminRoute && !isShelterRoute) {
      return response(404, { message: 'Route not found.' });
    }

    // =====================================================
    // ADMIN: GET REGISTRATION APPLICATIONS
    // =====================================================

    if (
      method === 'GET' &&
      routeKey === 'GET /admin/applications'
    ) {
      const [shelters, volunteers] = await Promise.all([
        dynamoDB.send(
          new QueryCommand({
            TableName: USERS_TABLE,
            IndexName: 'RoleApprovalIndex',
            KeyConditionExpression: 'roleApproval = :status',
            ExpressionAttributeValues: {
              ':status': 'SHELTER#PENDING',
            },
          })
        ),

        dynamoDB.send(
          new QueryCommand({
            TableName: USERS_TABLE,
            IndexName: 'RoleApprovalIndex',
            KeyConditionExpression: 'roleApproval = :status',
            ExpressionAttributeValues: {
              ':status': 'VOLUNTEER#PENDING',
            },
          })
        ),
      ]);

      const applications = [
        ...(shelters.Items || []),
        ...(volunteers.Items || []),
      ].map((user) => ({
        userId: user.userId,
        fullName: user.fullName,
        organizationName: user.organizationName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        approvalStatus: user.approvalStatus,
        address: user.address,
        capacity: user.capacity,
        availability: user.availability,
        createdAt: user.createdAt,
      }));

      return response(200, { applications });
    }

    // =====================================================
    // ADMIN: APPROVE OR REJECT REGISTRATION APPLICATIONS
    // =====================================================

    if (
      method === 'PATCH' &&
      routeKey === 'PATCH /admin/applications'
    ) {
      let body;

      try {
        body = JSON.parse(event.body || '{}');
      } catch {
        return response(400, {
          message: 'Invalid JSON body.',
        });
      }

      const { userId: targetUserId, decision } = body;

      if (
        typeof targetUserId !== 'string' ||
        !targetUserId.trim() ||
        !['APPROVED', 'REJECTED'].includes(decision)
      ) {
        return response(400, {
          message: 'Valid userId and decision are required.',
        });
      }

      if (targetUserId === userId) {
        return response(400, {
          message: 'You cannot change your own application status.',
        });
      }

      const targetResult = await dynamoDB.send(
        new GetCommand({
          TableName: USERS_TABLE,
          Key: { userId: targetUserId },
        })
      );

      const target = targetResult.Item;

      if (
        !target ||
        !['SHELTER', 'VOLUNTEER'].includes(target.role) ||
        target.approvalStatus !== 'PENDING'
      ) {
        return response(409, {
          message: 'Application not found or already processed.',
        });
      }

      const newStatus =
        decision === 'APPROVED' ? 'ACTIVE' : 'REJECTED';

      await dynamoDB.send(
        new UpdateCommand({
          TableName: USERS_TABLE,
          Key: { userId: targetUserId },
          UpdateExpression:
            'SET approvalStatus = :status, roleApproval = :roleApproval, updatedAt = :updatedAt',
          ConditionExpression:
            'approvalStatus = :pending AND #role IN (:shelter, :volunteer)',
          ExpressionAttributeNames: {
            '#role': 'role',
          },
          ExpressionAttributeValues: {
            ':status': newStatus,
            ':roleApproval': `${target.role}#${newStatus}`,
            ':updatedAt': new Date().toISOString(),
            ':pending': 'PENDING',
            ':shelter': 'SHELTER',
            ':volunteer': 'VOLUNTEER',
          },
        })
      );

      return response(200, {
        message: `Application ${newStatus.toLowerCase()} successfully.`,
        userId: targetUserId,
        approvalStatus: newStatus,
      });
    }

    // =====================================================
    // ADMIN: GET PENDING DONATIONS
    // =====================================================

    if (
      method === 'GET' &&
      routeKey === 'GET /admin/donations'
    ) {
      const result = await dynamoDB.send(
        new ScanCommand({
          TableName: DONATIONS_TABLE,
          FilterExpression: 'qualityStatus = :pending',
          ExpressionAttributeValues: {
            ':pending': 'PENDING_REVIEW',
          },
        })
      );

      return response(200, {
        donations: (result.Items || []).map((donation) => ({
          donationId: donation.donationId,
          donorId: donation.donorId,
          donorName: donation.donorName,
          itemType: donation.itemType,
          description: donation.description,
          quantity: donation.quantity,
          condition: donation.condition,
          usableMonths: donation.usableMonths,
          pickupAddress: donation.pickupAddress,
          qualityStatus: donation.qualityStatus,
          donationStatus: donation.donationStatus,
          createdAt: donation.createdAt,
        })),
      });
    }

    // =====================================================
    // ADMIN: APPROVE, REPAIR OR REJECT DONATIONS
    // =====================================================

    if (
      method === 'PATCH' &&
      routeKey === 'PATCH /admin/donations'
    ) {
      let body;

      try {
        body = JSON.parse(event.body || '{}');
      } catch {
        return response(400, {
          message: 'Invalid JSON body.',
        });
      }

      const { donationId, decision } = body;

      const decisions = {
        APPROVED: {
          qualityStatus: 'APPROVED',
          donationStatus: 'AVAILABLE',
        },
        NEEDS_REPAIR: {
          qualityStatus: 'NEEDS_MINOR_REPAIR',
          donationStatus: 'NEEDS_REPAIR',
        },
        REJECTED: {
          qualityStatus: 'REJECTED',
          donationStatus: 'REJECTED',
        },
      };

      if (
        typeof donationId !== 'string' ||
        !donationId.trim() ||
        !decisions[decision]
      ) {
        return response(400, {
          message: 'Valid donationId and decision are required.',
        });
      }

      const statuses = decisions[decision];
      const now = new Date().toISOString();

      await dynamoDB.send(
        new UpdateCommand({
          TableName: DONATIONS_TABLE,
          Key: { donationId },
          UpdateExpression:
            'SET qualityStatus = :quality, donationStatus = :status, reviewedBy = :admin, reviewedAt = :reviewedAt, updatedAt = :updatedAt',
          ConditionExpression:
            'attribute_exists(donationId) AND qualityStatus = :pending',
          ExpressionAttributeValues: {
            ':quality': statuses.qualityStatus,
            ':status': statuses.donationStatus,
            ':admin': userId,
            ':reviewedAt': now,
            ':updatedAt': now,
            ':pending': 'PENDING_REVIEW',
          },
        })
      );

      return response(200, {
        message: `Donation ${
          decision === 'NEEDS_REPAIR'
            ? 'marked for minor repair'
            : decision.toLowerCase()
        } successfully.`,
        donationId,
        qualityStatus: statuses.qualityStatus,
        donationStatus: statuses.donationStatus,
      });
    }

    // =====================================================
    // SHELTER: GET OWN NEEDS
    // =====================================================

    if (
      method === 'GET' &&
      routeKey === 'GET /shelter/needs'
    ) {
      const result = await dynamoDB.send(
        new QueryCommand({
          TableName: SHELTER_NEEDS_TABLE,
          KeyConditionExpression: 'shelterId = :shelterId',
          ExpressionAttributeValues: {
            ':shelterId': userId,
          },
        })
      );

      return response(200, {
        needs: result.Items || [],
      });
    }

    // =====================================================
    // SHELTER: CREATE A NEED
    // =====================================================

    if (
      method === 'POST' &&
      routeKey === 'POST /shelter/needs'
    ) {
      let body;

      try {
        body = JSON.parse(event.body || '{}');
      } catch {
        return response(400, {
          message: 'Invalid JSON body.',
        });
      }

      const {
        itemType,
        recipientGroup,
        requiredQuantity,
        usableStock,
        urgency,
        seasonEndDate,
      } = body;

      if (
        typeof itemType !== 'string' ||
        !itemType.trim() ||
        typeof recipientGroup !== 'string' ||
        !recipientGroup.trim() ||
        !Number.isInteger(requiredQuantity) ||
        requiredQuantity < 1 ||
        requiredQuantity > 100000 ||
        !Number.isInteger(usableStock) ||
        usableStock < 0 ||
        usableStock > 100000 ||
        !['LOW', 'MEDIUM', 'HIGH'].includes(urgency) ||
        typeof seasonEndDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(seasonEndDate) ||
        Number.isNaN(Date.parse(`${seasonEndDate}T00:00:00Z`))
      ) {
        return response(400, {
          message:
            'Please provide valid item, recipient group, quantities, urgency and season end date.',
        });
      }

      const now = new Date().toISOString();

      const need = {
        shelterId: userId,
        needId: randomUUID(),
        itemType: itemType.trim().toUpperCase(),
        recipientGroup: recipientGroup.trim().toUpperCase(),
        requiredQuantity,
        usableStock,
        reservedQuantity: 0,
        urgency,
        seasonEndDate,
        createdAt: now,
        updatedAt: now,
      };

      await dynamoDB.send(
        new PutCommand({
          TableName: SHELTER_NEEDS_TABLE,
          Item: need,
          ConditionExpression:
            'attribute_not_exists(shelterId) AND attribute_not_exists(needId)',
        })
      );

      return response(201, {
        message: 'Shelter need created successfully.',
        need,
      });
    }

    // =====================================================
    // SHELTER: UPDATE OWN NEED
    // =====================================================

    if (
      method === 'PATCH' &&
      routeKey === 'PATCH /shelter/needs'
    ) {
      let body;

      try {
        body = JSON.parse(event.body || '{}');
      } catch {
        return response(400, {
          message: 'Invalid JSON body.',
        });
      }

      const {
        needId,
        requiredQuantity,
        usableStock,
        urgency,
        seasonEndDate,
      } = body;

      if (
        typeof needId !== 'string' ||
        !needId.trim() ||
        !Number.isInteger(requiredQuantity) ||
        requiredQuantity < 1 ||
        requiredQuantity > 100000 ||
        !Number.isInteger(usableStock) ||
        usableStock < 0 ||
        usableStock > 100000 ||
        !['LOW', 'MEDIUM', 'HIGH'].includes(urgency) ||
        typeof seasonEndDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(seasonEndDate) ||
        Number.isNaN(Date.parse(`${seasonEndDate}T00:00:00Z`))
      ) {
        return response(400, {
          message:
            'Valid needId, quantities, urgency and season end date are required.',
        });
      }

      try {
        await dynamoDB.send(
          new UpdateCommand({
            TableName: SHELTER_NEEDS_TABLE,
            Key: {
              shelterId: userId,
              needId,
            },
            UpdateExpression:
              'SET requiredQuantity = :required, usableStock = :stock, urgency = :urgency, seasonEndDate = :endDate, updatedAt = :updatedAt',
            ConditionExpression: 'attribute_exists(needId)',
            ExpressionAttributeValues: {
              ':required': requiredQuantity,
              ':stock': usableStock,
              ':urgency': urgency,
              ':endDate': seasonEndDate,
              ':updatedAt': new Date().toISOString(),
            },
          })
        );
      } catch (error) {
        if (error.name === 'ConditionalCheckFailedException') {
          return response(404, {
            message: 'Shelter need not found.',
          });
        }

        throw error;
      }

      return response(200, {
        message: 'Shelter need updated successfully.',
        needId,
      });
    }

    return response(404, { message: 'Route not found.' });

  } catch (error) {
    console.error('Admin/Shelter operation error:', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return response(409, {
        message: 'This application, donation or shelter need has already been processed or changed.',
      });
    }

    return response(500, {
      message: 'Unable to process request.',
    });
  }
};
