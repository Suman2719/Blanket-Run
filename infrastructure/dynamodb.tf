
# --------------------------------------------------
# Blanket Run - DynamoDB Infrastructure
# Region: ap-south-1 (Mumbai)
# Billing: On-demand
# --------------------------------------------------

locals {
  common_tags = {
    Project     = "BlanketRun"
    Environment = "Development"
    ManagedBy   = "Terraform"
  }
}

# --------------------------------------------------
# 1. USERS
# --------------------------------------------------

resource "aws_dynamodb_table" "users" {
  name         = "BlanketRun-Users"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "userId"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "roleApproval"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  global_secondary_index {
    name = "RoleApprovalIndex"
    key_schema {
      attribute_name = "roleApproval"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}

# --------------------------------------------------
# 2. SHELTERS
# --------------------------------------------------

resource "aws_dynamodb_table" "shelters" {
  name         = "BlanketRun-Shelters"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "shelterId"

  attribute {
    name = "shelterId"
    type = "S"
  }

  attribute {
    name = "approvalStatus"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  global_secondary_index {
    name = "ShelterApprovalIndex"

    key_schema {
      attribute_name = "approvalStatus"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}

# --------------------------------------------------
# 3. SHELTER NEEDS
# --------------------------------------------------

resource "aws_dynamodb_table" "shelter_needs" {
  name         = "BlanketRun-ShelterNeeds"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "shelterId"
  range_key    = "needId"

  attribute {
    name = "shelterId"
    type = "S"
  }

  attribute {
    name = "needId"
    type = "S"
  }

  attribute {
    name = "itemRecipient"
    type = "S"
  }

  attribute {
    name = "urgencyUpdatedAt"
    type = "S"
  }

  global_secondary_index {
    name = "ItemRecipientIndex"

    key_schema {
      attribute_name = "itemRecipient"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "urgencyUpdatedAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}

# --------------------------------------------------
# 4. DONATIONS
# --------------------------------------------------

resource "aws_dynamodb_table" "donations" {
  name         = "BlanketRun-Donations"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "donationId"

  attribute {
    name = "donationId"
    type = "S"
  }

  attribute {
    name = "donorId"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  attribute {
    name = "itemRecipientStatus"
    type = "S"
  }

  global_secondary_index {
    name = "DonorDonationsIndex"

    key_schema {
      attribute_name = "donorId"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  global_secondary_index {
    name = "AvailableDonationIndex"

    key_schema {
      attribute_name = "itemRecipientStatus"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}

# --------------------------------------------------
# 5. ALLOCATIONS
# --------------------------------------------------

resource "aws_dynamodb_table" "allocations" {
  name         = "BlanketRun-Allocations"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "allocationId"

  attribute {
    name = "allocationId"
    type = "S"
  }

  attribute {
    name = "shelterId"
    type = "S"
  }

  attribute {
    name = "donationId"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  global_secondary_index {
    name = "ShelterAllocationsIndex"

    key_schema {
      attribute_name = "shelterId"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  global_secondary_index {
    name = "DonationAllocationsIndex"

    key_schema {
      attribute_name = "donationId"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "createdAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}

# --------------------------------------------------
# 6. PICKUP CLAIMS
# --------------------------------------------------

resource "aws_dynamodb_table" "pickup_claims" {
  name         = "BlanketRun-PickupClaims"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "claimId"

  attribute {
    name = "claimId"
    type = "S"
  }

  attribute {
    name = "volunteerId"
    type = "S"
  }

  attribute {
    name = "status"
    type = "S"
  }

  attribute {
    name = "claimedAt"
    type = "S"
  }

  global_secondary_index {
    name = "VolunteerClaimsIndex"

    key_schema {
      attribute_name = "volunteerId"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "claimedAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  global_secondary_index {
    name = "ClaimStatusIndex"

    key_schema {
      attribute_name = "status"
      key_type       = "HASH"
    }

    key_schema {
      attribute_name = "claimedAt"
      key_type       = "RANGE"
    }
    projection_type = "ALL"
  }

  tags = local.common_tags
}
