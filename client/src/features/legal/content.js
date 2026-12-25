// The words of /privacy and /terms. They are public promises: when the app starts to save something
// new, or uses another company, change them here too, with the date.

const UPDATED = '25 December 2026';

export const PRIVACY = {
  title: 'Privacy policy',
  updated: UPDATED,
  intro:
    'Splitzy helps you split bills with friends. This page says what we save about you, why, and what you can change.',
  sections: [
    {
      title: 'What we save',
      points: [
        'Your account: name, email address, and your UPI ID and photo if you add them.',
        'Your password, scrambled so that nobody can read it. If you only use Google, there is no password.',
        'What you put in: groups, expenses, notes, budgets and payments, and a history of changes.',
        'Logins: the time, the internet (IP) address and the type of browser or phone. This helps us keep accounts safe.',
      ],
      after: 'We never ask for your bank details or UPI PIN. Payments happen in your own UPI app.',
    },
    {
      title: 'When you use Google to log in',
      points: [
        'Google tells us your name, your email address, whether that email is confirmed, and an ID number for your Google account.',
        'We use this only to make your Splitzy account and to log you in.',
        'We save your name, email address and that ID number. We can’t see your Google password, contacts, Gmail or files.',
        'We don’t sell it, use it for ads, or use it to train AI.',
      ],
    },
    {
      title: 'What we use it for',
      points: [
        'To show who paid, who owes whom, and to help you settle up.',
        'To send emails you need, like signup codes and password links.',
        'To remind you when you owe a friend. You can turn these emails off in your profile.',
      ],
      after: 'There are no ads on Splitzy, and we don’t sell your information.',
    },
    {
      title: 'Who can see it',
      points: [
        'People in your groups see your name, photo and UPI ID, and the expenses and payments in that group.',
        'Anyone with a group’s invite link sees the group’s name and the first names of some members.',
        'Your email address is not shown to other members.',
      ],
    },
    {
      title: 'Companies that help us run Splitzy',
      points: [
        'MongoDB Atlas keeps the database.',
        'Render runs our server, and Vercel delivers the website.',
        'Amazon SES sends our emails.',
        'Google, only if you log in with Google.',
      ],
      after:
        'They handle your information only to do this work. Some of their computers are outside India.',
    },
    {
      title: 'Cookies',
      text: 'We only use cookies that log you in and keep you logged in. There are no cookies for ads or for following you around.',
    },
    {
      title: 'How long we keep it, and what you can change',
      points: [
        'We keep your information while you have an account. Notifications are deleted after 90 days.',
        'You can change your name and UPI ID, and change or remove your photo, in your profile at any time.',
        'Splitzy can’t delete a whole account yet.',
      ],
    },
    {
      title: 'Keeping it safe',
      text: 'Everything travels over an encrypted connection, and only members can open a group. No website can promise perfect safety. If something goes wrong with your information, we will tell you.',
    },
    {
      title: 'Changes',
      text: 'If this page changes, we change the date at the top. For a big change we also tell you by email or in the app.',
    },
  ],
};

export const TERMS = {
  title: 'Terms of use',
  updated: UPDATED,
  intro: 'These are the rules for using Splitzy. By making an account you agree to them.',
  sections: [
    {
      title: 'What Splitzy does',
      text: 'Splitzy keeps track of shared expenses and shows who owes whom. It is free. It is not a bank or a payment company, and it never holds your money.',
    },
    {
      title: 'Payments',
      points: [
        'You pay each other directly, with your own UPI app or in cash.',
        'Check the name and the amount in your UPI app before you pay. We can’t undo or refund a payment.',
        'A payment counts in Splitzy after the person who got the money confirms it.',
      ],
    },
    {
      title: 'Your account',
      points: [
        'Use your own email address and keep your login to yourself.',
        'If you are under 18, ask a parent or guardian first.',
        'You can stop using Splitzy at any time.',
      ],
    },
    {
      title: 'Please don’t',
      points: [
        'Add false expenses, or bother or cheat other people.',
        'Break the law with Splitzy, or try to break into it or overload it.',
      ],
      after: 'We can close an account that does this.',
    },
    {
      title: 'What we can’t promise',
      text: 'We work hard to get the numbers right, but Splitzy comes as it is. It can be down or have a mistake, so check important amounts yourself. As far as the law allows, we are not responsible for money lost or for arguments between members.',
    },
    {
      title: 'Changes',
      text: 'If these rules change, we change the date at the top. The laws of India apply.',
    },
  ],
};
