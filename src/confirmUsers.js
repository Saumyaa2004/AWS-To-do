require('dotenv').config();
const { CognitoIdentityProviderClient, ListUsersCommand, AdminConfirmSignUpCommand } = require("@aws-sdk/client-cognito-identity-provider");

const REGION = "us-west-2";
const USER_POOL_ID = "us-west-2_Gq7zEWLAo";

// Create the client with credentials
const client = new CognitoIdentityProviderClient({ 
  region: REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

async function confirmAllUsers() {
  try {
    console.log('Starting user confirmation process...');
    console.log('Using User Pool ID:', USER_POOL_ID);
    
    // List all users
    const listUsersCommand = new ListUsersCommand({
      UserPoolId: USER_POOL_ID,
      Filter: "cognito:user_status = \"UNCONFIRMED\""
    });

    const { Users } = await client.send(listUsersCommand);
    console.log(`Found ${Users?.length || 0} unconfirmed users`);

    if (!Users || Users.length === 0) {
      console.log('No unconfirmed users found.');
      return;
    }

    // Confirm each unconfirmed user
    for (const user of Users) {
      try {
        console.log(`Attempting to confirm user: ${user.Username}`);
        
        const confirmCommand = new AdminConfirmSignUpCommand({
          UserPoolId: USER_POOL_ID,
          Username: user.Username,
        });

        await client.send(confirmCommand);
        console.log(`Successfully confirmed user: ${user.Username}`);
      } catch (confirmError) {
        console.error(`Error confirming user ${user.Username}:`, confirmError);
      }
    }

    console.log("Finished processing all users!");
  } catch (error) {
    console.error("Error in confirmAllUsers:", error);
    throw error;
  }
}

// Run the confirmation
confirmAllUsers()
  .then(() => console.log('Script completed successfully'))
  .catch(err => {
    console.error('Script failed:', err);
    process.exit(1);
  }); 