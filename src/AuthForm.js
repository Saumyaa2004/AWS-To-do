import React, { useState } from 'react';
import { signUp, signIn, getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { CognitoIdentityProviderClient, AdminConfirmSignUpCommand } from "@aws-sdk/client-cognito-identity-provider";
import awsConfig from './awsConfig';

const USER_POOL_ID = awsConfig.aws_user_pools_id;
const client = new CognitoIdentityProviderClient({ 
  region: awsConfig.aws_cognito_region,
  credentials: awsConfig.credentials
});

function AuthForm({ onAuthSuccess }) {
  const [formType, setFormType] = useState("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const confirmUser = async (username) => {
    try {
      const command = new AdminConfirmSignUpCommand({
        UserPoolId: USER_POOL_ID,
        Username: username,
      });
      await client.send(command);
      console.log('User confirmed successfully');
    } catch (err) {
      console.error('Error confirming user:', err);
      throw err;
    }
  };

  const handleSignUp = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Attempting sign up with:', { email });
      const signUpResult = await signUp({
        username: email,
        password,
        attributes: {
          email,
        },
      });
      
      console.log('Sign up result:', signUpResult);
      
      // Auto-confirm the user
      await confirmUser(email);
      
      // After successful signup and confirmation, automatically sign in
      await handleSignIn();
    } catch (err) {
      console.error("Sign up error details:", err);
      if (err.name === 'UsernameExistsException') {
        setError('An account with this email already exists. Please sign in instead.');
      } else {
        setError(err.message || "Sign up failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Attempting sign in with:', { email });
      const signInResult = await signIn({ username: email, password });
      console.log('Sign in result:', signInResult);

      if (signInResult.isSignedIn) {
        console.log('User is signed in, fetching session...');
        const session = await fetchAuthSession();
        console.log('Session:', session);
        
        const currentUser = await getCurrentUser();
        console.log('Current user:', currentUser);
        
        if (session.tokens?.idToken) {
          const idToken = typeof session.tokens.idToken === 'string' 
            ? session.tokens.idToken 
            : session.tokens.idToken.toString();
            
          console.log('ID Token type:', typeof idToken, 'length:', idToken.length);
          
          if (typeof idToken === 'string' && idToken.length > 0) {
            onAuthSuccess({
              userId: currentUser.userId,
              email: currentUser.signInDetails?.loginId || email,
              token: idToken
            });
          } else {
            throw new Error('Invalid token format received');
          }
        } else {
          throw new Error('No ID token found in session');
        }
      } else {
        console.log('Sign in not successful, next step:', signInResult.nextStep);
        throw new Error('Sign in was not successful. Please check your credentials.');
      }
    } catch (err) {
      console.error("Sign in error details:", err);
      if (err.name === 'NotAuthorizedException') {
        setError('Incorrect username or password. Please try again.');
      } else if (err.name === 'UserNotFoundException') {
        setError('No account found with this email. Please sign up first.');
      } else {
        setError(err.message || "Sign in failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    if (formType === "signUp") {
      await handleSignUp();
    } else {
      await handleSignIn();
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>{formType === "signUp" ? "Sign Up" : "Sign In"}</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            className="auth-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
          <input
            type="password"
            placeholder="Password"
            className="auth-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
          <button 
            type="submit" 
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : formType === "signUp" ? "Sign Up" : "Sign In"}
          </button>
        </form>
        <p
          className="toggle-text"
          onClick={() => {
            if (!isLoading) {
              setError(null);
              setFormType(formType === "signUp" ? "signIn" : "signUp");
            }
          }}
        >
          {formType === "signUp"
            ? "Already have an account? Sign In"
            : "No account? Sign Up"}
        </p>
      </div>
    </div>
  );
}

export default AuthForm;
