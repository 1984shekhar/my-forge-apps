# FCF Bulk Edit Invoke Repro App

**Bug:** `invoke()` fails in `issue-bulk-edit` experience because  
`POST /rest/internal/2/forge/context/token` returns **400 Bad Request** when  
the platform injects `"issues"` and `"projects"` into the extension context —  
properties the endpoint's own JSON schema refuses to accept.

**Internal investigation:** https://hello.atlassian.net/wiki/spaces/~63c7ab2f6178fcc941d8ccbf/pages/6977036723/

---

## App structure

```
ecohelp-143594-repro/
├── manifest.yml                  # jira:customField with issue-bulk-edit experience
├── package.json                  # Backend deps (@forge/api, @forge/resolver)
├── tsconfig.json
├── src/
│   └── resolvers/
│       └── index.ts              # Backend resolver – get-field-config
└── static/
    └── edit/                     # Custom UI edit resource
        ├── package.json          # Frontend deps (@forge/bridge, react)
        ├── public/
        │   └── index.html
        └── src/
            └── index.jsx         # Calls invoke() on mount to trigger the bug
```

---

## Setup & deploy

### Prerequisites
- Forge CLI installed: `npm install -g @forge/cli`
- Logged in: `forge login`
- Node.js 18+

### 1. Register the app (first time only)

```bash
cd Development/ecohelp-143594-repro

# This generates a real app ID – replace the placeholder in manifest.yml
forge register
```

### 2. Install backend dependencies

```bash
npm install
```

### 3. Build & install the frontend

```bash
cd static/edit
npm install
npm run build
cd ../..
```

### 4. Deploy

```bash
forge deploy --non-interactive -e development
```

### 5. Install on a Jira Cloud site

```bash
forge install --non-interactive \
  --site <your-site>.atlassian.net \
  --product jira \
  --environment development
```

### 6. Configure the custom field in Jira

1. Go to **Jira Settings → Issues → Custom Fields**.
2. Find **"Bulk Edit Invoke Repro Field"** and click **Edit**.
3. Associate it with your project's **Issue View**, **Create**, and **Bulk Edit** screens.

---

## How to reproduce the bug

### ✅ Working — single issue edit

1. Open any issue in the project.
2. Find the **"Bulk Edit Invoke Repro Field"** on the issue view.
3. Click to edit it.
4. The edit UI loads and shows:
   > **✅ invoke() succeeded**
   > *Resolver reached successfully – invoke() works in this experience*

### ❌ Broken — bulk edit

1. Go to the project's issue list.
2. Select **2 or more issues** using the checkboxes.
3. Click **"Bulk Edit"** (or **Actions → Bulk Change**).
4. Find **"Bulk Edit Invoke Repro Field"** in the field list and select it.
5. The edit UI loads and shows:
   > **❌ invoke() FAILED**
   > *invoke() rejected – check browser DevTools Network tab for the POST /forge/context/token 400 response.*

6. Open **DevTools → Network** and inspect the failed request:
   - **URL:** `POST https://<site>.atlassian.net/rest/internal/2/forge/context/token`
   - **Status:** `400 Bad Request`
   - **Response body:**
     ```json
     {
       "errorMessages": [
         "Extension context failed to validate against the schema: object instance has properties which are not allowed by the schema: [\"issues\",\"projects\"]"
       ],
       "errors": {}
     }
     ```

---

## Root cause (for Atlassian engineers)

The platform correctly populates the extension context with `issues[]` and  
`projects[]` when rendering a custom field in `issue-bulk-edit` (it is a  
multi-issue surface, so this is semantically correct).

However, `ForgeContextTokenServiceImpl.java` validates the context against the  
schema defined in:

```
jira-domains/platform/ecosystem/forge/jira-forge-modules/src/main/resources/forge/context/schemas.yaml
```

That schema does not allow `issues` or `projects` as properties for  
`jira:customField` contexts → the token request is rejected before the resolver  
is ever called.

**Fix:** Update `schemas.yaml` to allow `issues[]` and `projects[]` when  
`renderContext` / `experience` is `issue-bulk-edit`.

Related PR (partial fix for the enum value): https://bitbucket.org/atlassian/jira/pull-requests/182985/overview  
Related FE fix (UIE-525): https://bitbucket.org/atlassian/atlassian-frontend-monorepo/pull-requests/362353/overview

---

## Notes

- `view.submit()` and `view.close()` **work** in bulk-edit because they do not  
  require a context token.
- Only `invoke()` (and any other bridge call that needs `/forge/context/token`)  
  is broken.
- The bug is **100% on the platform side** — no workaround exists at the app  
  level since the 400 is thrown before any app code in the resolver runs.
