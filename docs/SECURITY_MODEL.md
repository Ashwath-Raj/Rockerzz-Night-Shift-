# Local security model

The supported boundary is a trusted operator on a single-user machine. Keep the Vite server on loopback and the evidence subtree on an operator-controlled filesystem. Unix indexing requires owner-only permissions for the evidence directory and database. On Windows, use a checkout under the operator's profile with private filesystem permissions. Account access controls the source files. The browser token limits access to the cross-run API.

The HTTP routes check the connecting socket, Host and Origin before returning evidence. Cross-run search also checks a dedicated operator token. Supply it only in the Authorization header. Keep it in the Git-ignored root `.env.local`. The browser keeps the token in the search form for the current page; request results and tokens are excluded from application storage. There are no mutations through the search API.

The import uses closed-run verification, a Git tree comparison for local runs, and the archive reconciler for the public extract. It stores scoped text, relative citations and revision IDs. Checks reject linked paths, partial runs, unresolved graph edges and a changed revision for an indexed run. Search uses bound SQLite inputs. Source custody remains the operator's responsibility. A local account with write access to the entire checkout and database is inside the trust boundary.

Run the [verification commands](TEST_EVIDENCE.md) for boundary tests. Shared identity, protected reviewer custody, multi-tenant isolation, worker credentials, provider webhooks and deployed network policy require separate verification.
