# 🧣 Blanket Run

### A little warmth. A big difference.

Blanket Run is an AWS-powered winter donation coordination platform connecting donors, shelters, and volunteers to help winter essentials reach people who need them.

**Initial operating region:** Asansol, West Bengal, India.

## The Problem

During winter, shelters and vulnerable communities need blankets and warm clothing. However, coordinating donations, identifying actual requirements, and managing deliveries can be challenging.

Blanket Run provides a centralised platform to coordinate donations, shelter requirements, volunteer pickups, and deliveries while keeping inventory accurate.

## Features

### Donors
- Register and submit winter essentials.
- Specify item type, quantity, condition, usable lifespan, and pickup address.

### Shelters
- Register and receive administrator approval.
- Add and update winter-essential requirements.
- Track required, usable, reserved, and unmet quantities.

### Administrators
- Approve or reject shelter and volunteer applications.
- Review donations and approve, reject, or flag items for repair.

### Volunteers
- View available donation opportunities.
- View smart shelter matches and suggested allocation quantities.
- Claim donations and update pickup and delivery status.

### Smart Matching and Inventory Management
- Match donations with unmet shelter requirements.
- Consider item type, urgency, quantity, condition, and usable lifespan.
- Support partial allocation so donations are not unnecessarily assigned beyond shelter requirements.
- Use DynamoDB transactions and conditional updates to protect against duplicate claims and conflicting inventory changes.
- Automatically update shelter inventory after successful delivery.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, JavaScript |
| Build Tool | Vite |
| Authentication | Amazon Cognito |
| API | Amazon API Gateway |
| Backend | AWS Lambda, Node.js |
| Database | Amazon DynamoDB |
| Infrastructure as Code | Terraform |
| AWS SDK | AWS SDK for JavaScript v3 |
| Version Control | Git, GitHub |

**AWS Region:** `ap-south-1` (Mumbai)

## AWS Architecture

```text
             React.js Frontend
                    |
                    v
             Amazon Cognito
              Authentication
                    |
                    v
            Amazon API Gateway
               JWT Authorizer
                    |
                    v
               AWS Lambda
              Node.js Backend
                    |
                    v
             Amazon DynamoDB
                    |
       +------------+------------+
       |            |            |
      Users      Donations   Shelter Needs
                    |
               Pickup Claims
```

Terraform manages the AWS infrastructure.

## Application Workflow

1. Donors, shelters, and volunteers register.
2. Administrators approve shelter and volunteer accounts.
3. Donors submit winter-essential donations.
4. Administrators review and approve donations.
5. Shelters publish their requirements.
6. The matching system identifies suitable donation opportunities.
7. Volunteers claim the required quantity.
8. Shelter inventory is reserved for the claim.
9. Volunteers mark donations as picked up and delivered.
10. Successful delivery updates the shelter's usable inventory.

## Project Structure

```text
Blanket-Run/
├── frontend/
│   └── src/
│       ├── config/
│       └── pages/
│           ├── admin/
│           ├── donor/
│           ├── shelter/
│           └── volunteer/
├── backend/
│   └── lambda/
│       ├── post-confirmation/
│       ├── get-profile/
│       ├── admin-approval/
│       ├── create-donation/
│       └── volunteer-workflow/
└── infrastructure/
    ├── providers.tf
    ├── main.tf
    ├── cognito.tf
    ├── dynamodb.tf
    ├── profile-api.tf
    └── volunteer-workflow.tf
```

## Local Setup

### Prerequisites
- Node.js and npm
- Git
- AWS CLI
- Terraform
- AWS account with the required permissions

### Clone the repository

```bash
git clone https://github.com/Suman2719/Blanket-Run.git
cd Blanket-Run
```

### Install frontend dependencies

```bash
cd frontend
npm install
```

### Configure environment

Refer to `frontend/.env.example` for the API endpoint configuration.

Configure the Cognito User Pool ID and App Client ID in:

```text
frontend/src/config/amplify.js
```

Use the appropriate values for your AWS environment.

### Start the frontend

```bash
npm run dev
```

### Infrastructure

After configuring AWS credentials and the Terraform provider:

```bash
cd infrastructure
terraform init
terraform validate
terraform plan
terraform apply
```

## Security

- Amazon Cognito provides user authentication.
- API Gateway uses JWT authorisation.
- Backend functions validate user roles and approval status.
- DynamoDB transactions and conditional writes protect inventory and claim operations.
- Terraform manages infrastructure as code.
- Never commit AWS credentials, private keys, environment secrets, or Terraform state files.

## Future Enhancements

- Geographical route optimisation.
- Real-time notifications.
- AI-assisted donation allocation explanations.
- Donation image uploads.
- Expansion to additional regions.

## Built For

**AWS Winter Hacks 2026**

Making winter easier through technology, community participation, and coordinated donations.

**GitHub Repository:** https://github.com/Suman2719/Blanket-Run