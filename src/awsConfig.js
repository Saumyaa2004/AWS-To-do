const awsConfig = {
    aws_project_region: 'us-west-2',
    aws_cognito_region: 'us-west-2',
    aws_user_pools_id: 'us-west-2_Gq7zEWLAo',
    aws_user_pools_web_client_id: '2p6utadfa8spp5iv3fcs7hai6l',
    credentials: {
      accessKeyId: process.env.REACT_APP_AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.REACT_APP_AWS_SECRET_ACCESS_KEY,
    }
  };
  
  export default awsConfig;
