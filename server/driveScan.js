"use strict";

const FOLDER_MIME = "application/vnd.google-apps.folder";

const FIELDS =
  "nextPageToken, files(id,name,mimeType,size,modifiedTime,webViewLink,shared,permissions(id,role,type,emailAddress,domain))";

/**
 * BFS-walks a Drive folder tree starting at rootFolderId, returning every
 * non-folder file found (with its permissions metadata) up to maxFiles,
 * stopping recursion past maxDepth. Never reads file contents — only calls
 * files.list, which returns metadata.
 */
async function scanFolder(drive, rootFolderId, { maxFiles = 1000, maxDepth = 6 } = {}) {
  const files = [];
  let truncated = false;
  const queue = [{ id: rootFolderId, depth: 0 }];

  while (queue.length > 0) {
    const { id: folderId, depth } = queue.shift();
    let pageToken;

    do {
      const res = await drive.files.list({
        q: `'${folderId}' in parents and trashed = false`,
        fields: FIELDS,
        pageSize: 1000,
        pageToken,
      });

      for (const file of res.data.files || []) {
        if (file.mimeType === FOLDER_MIME) {
          if (depth < maxDepth) {
            queue.push({ id: file.id, depth: depth + 1 });
          } else {
            truncated = true;
          }
          continue;
        }

        if (files.length >= maxFiles) {
          truncated = true;
          break;
        }
        files.push(file);
      }

      pageToken = res.data.nextPageToken;
    } while (pageToken && files.length < maxFiles);

    if (files.length >= maxFiles) {
      truncated = true;
      break;
    }
  }

  return { files, truncated };
}

module.exports = { scanFolder, FOLDER_MIME };
