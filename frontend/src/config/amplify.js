
import { Amplify } from 'aws-amplify';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-south-1_2ue6nVOgl',
      userPoolClientId: '4l208grtnm4b39bueflitkh525',

      signUpVerificationMethod: 'code',

      loginWith: {
        email: true,
      },
    },
  },
});
