import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      generateEmailSubject: () => 'Reset your Portal password',
      generateEmailHTML: ({ token }) => {
        const baseURL = process.env.PUBLIC_SERVER_URL || 'http://localhost:3000'
        const resetURL = new URL('/auth/reset-password', baseURL)
        resetURL.searchParams.set('token', token)

        return `
          <p>We received a request to reset your Portal password.</p>
          <p><a href="${resetURL.toString()}">Choose a new password</a></p>
          <p>This link expires in one hour. If you did not request a reset, you can ignore this email.</p>
        `
      },
    },
  },
  fields: [
    {
      name: 'username',
      type: 'text',
      required: true,
      defaultValue: ({ req }) => req?.user?.email?.split('@')[0] || 'user',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'spaces',
      type: 'relationship',
      relationTo: 'spaces',
      hasMany: true,
      admin: {
        description: 'Spaces this user is a member of',
      },
    },
    {
      name: 'lastVisitedSpace',
      type: 'text',
      required: false,
      admin: {
        description: 'The last space the user visited'
      }
    },
  ],
}
