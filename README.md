# AWS Todo App

A serverless todo application built with React and AWS services.

## Setup Instructions

1. Clone the repository
```bash
git clone <repository-url>
cd aws-todo-app
```

2. Install dependencies
```bash
npm install
```

3. Environment Variables
Create a `.env` file in the root directory with the following variables:

```env
# API Gateway URL from AWS
REACT_APP_API_URL=https://your-api-gateway-url.amazonaws.com/prod
```

4. AWS Configuration
Create `src/awsConfig.js` with your AWS Cognito details:
```javascript
const awsConfig = {
  aws_cognito_region: "YOUR_REGION",
  aws_user_pools_id: "YOUR_USER_POOL_ID",
  aws_user_pools_web_client_id: "YOUR_CLIENT_ID",
  aws_mandatory_sign_in: "enable",
  aws_cognito_identity_pool_id: "YOUR_IDENTITY_POOL_ID",
  aws_cognito_signup_attributes: ["EMAIL"],
  aws_cognito_mfa_configuration: "OFF",
  aws_cognito_password_protection_settings: {
    passwordPolicyMinLength: 8,
    passwordPolicyCharacters: []
  },
  aws_cognito_verification_mechanisms: ["EMAIL"]
};

export default awsConfig;
```

5. Start the application
```bash
npm start
```

## Required AWS Services

1. Cognito User Pool
2. Cognito Identity Pool
3. API Gateway
4. Lambda Functions
5. DynamoDB

## Environment Variables Explanation

- `REACT_APP_API_URL`: Your API Gateway endpoint URL for the backend services

## Security Notes

- Never commit `.env` file to version control
- Keep AWS credentials secure
- Use appropriate IAM roles and permissions
- Enable CORS only for your application domain

## Available Scripts

- `npm start`: Run the app in development mode
- `npm test`: Launch the test runner
- `npm run build`: Build the app for production

## Troubleshooting

If you encounter issues:
1. Check AWS credentials are properly configured
2. Verify environment variables are set correctly
3. Ensure AWS services are properly configured
4. Check browser console for errors (F12)

## Support

For issues and questions, please open a GitHub issue.
