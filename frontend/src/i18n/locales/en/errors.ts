export const errorsEn = {
  http: {
    400: 'Invalid request parameters. Please check your input.',
    401: 'Authentication required. Please sign in to your account.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'Selected dates are already booked or a room availability conflict occurred.',
    422: 'Submitted data failed validation.',
    429: 'Too many requests. Please wait a moment and try again.',
    500: 'Internal server error. Please try again later.',
    502: 'Gateway error while reaching the service.',
    503: 'Service is temporarily unavailable. Please try again later.',
    504: 'Server response timed out.',
    network: 'Could not connect to the server. Check your connection or API Gateway URL.',
    timeout: 'The server did not respond in time. Please try again.',
    unknown: 'An unexpected error occurred.',
  },
  system: {
    notFoundCode: '404',
    notFoundTitle: 'Page Not Found',
    notFoundDescription:
      'The requested route or resource does not exist. Check the address or return to the hotels catalog.',
    accessDeniedCode: '403',
    accessDeniedTitle: 'Access Denied',
    accessDeniedDescription: 'Your account does not have sufficient permissions to view this section.',
    accessDeniedRoleHint: 'Current role: {role}. Use DevToolbar to switch demo roles when testing.',
    unavailableCode: '503',
    unavailableTitle: 'Service Temporarily Unavailable',
    unavailableDescription:
      'The platform or one of its microservices is temporarily unresponsive. Please try again in a few minutes.',
    goToLogin: 'Go to Sign In',
  },
} as const;
