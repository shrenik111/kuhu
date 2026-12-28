# Setting up (persons 2, 3 and 4)

This takes about 20 minutes, once.

1. Accept the GitHub invitation from Person 1. It is in your email.
2. Install [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org) (press the big LTS button) and [VS Code](https://code.visualstudio.com).
3. Open [your GitHub email settings](https://github.com/settings/emails) and tick "Keep my email addresses private". The page shows an address that ends in `noreply.github.com`. Our repository will be public, so use that one here:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "the address that ends in noreply.github.com"
   ```

4. Get the code and start it. Person 1 has the exact link.

   ```bash
   git clone https://github.com/shrenik111/kuhu.git
   cd kuhu
   npm install
   npm run dev
   ```

5. Open http://localhost:5173, type `K7QX-2MD5` and press Check. You should see "This notice is real".

Keep that window running. When you save a file, the page updates by itself.

**Stuck for more than 10 minutes?** Work in the browser instead, with nothing to install. On our GitHub page press Code, then Codespaces, then "Create codespace on main". Wait until it is ready, then type `npm run dev` in its terminal.

## Asking ChatGPT or Claude for help

- They cannot see our project. Always paste the whole prompt that Person 1 sends you, and the whole file if you already have one.
- When something breaks, paste the full error message.
- Ask "explain this line by line, I am a beginner" until you could explain it to a judge. That is part of the job: a team that can't explain its code can be disqualified.
- Write down what you used it for in your file in `docs/ai-usage/`.
