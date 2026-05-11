import { IEnvironment } from '../app/core/models/environment.interface';

export const environment: IEnvironment = {
  appwriteEndpoint: 'https://sgp.cloud.appwrite.io/v1',
  appwriteProjectId: '69fe1c3c0022612a2275',
  appwriteProjectName: 'amitendus-log',
  siteName: "Amitendu's Log",
  databaseId: '69ff47e50000fec28e80',
  postsCollectionId: 'blog_db',
  authorsCollectionId: 'authors',
  accountsCollectionId: 'registered_accounts',
  bucketId: '69ff54350014ef93e398',
  userId: '69ff4ad30035ca1b657e',
  socialLinks: [
    {
      platform: 'GitHub',
      url: 'https://github.com/ShadowAmitendu',
      icon: 'bootstrapGithub',
      ariaLabel: 'GitHub',
    },
    {
      platform: 'LinkedIn',
      url: 'https://linkedin.com/in/amitendu',
      icon: 'bootstrapLinkedin',
      ariaLabel: 'LinkedIn',
    },
    {
      platform: 'Twitter',
      url: 'https://twitter.com/@shadow_amitendu',
      icon: 'bootstrapTwitterX',
      ariaLabel: 'Twitter',
    },
    {
      platform: 'Instagram',
      url: 'https://instagram.com/shadowamitendu',
      icon: 'simpleInstagram',
      ariaLabel: 'Instagram',
    },
    {
      platform: 'YouTube',
      url: 'https://youtube.com/@ShadowAmitendu',
      icon: 'simpleYoutube',
      ariaLabel: 'YouTube',
    },
    {
      platform: 'Peerlist',
      url: 'https://peerlist.io/amitendu',
      icon: 'simplePeerlist',
      ariaLabel: 'Peerlist',
    },
  ],
};
