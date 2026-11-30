// Builds a MongoDB filter for active published notices scoped strictly to a school owner
// and the target portal role (student / teacher / parent), branch, section, class, and date window.
export const buildPortalNoticeFilter = ({
  ownerId = null,
  audiences = ["all"],
  branchIds = [],
  classIds = [],
  sections = [],
} = {}) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const endOfToday = new Date();
  endOfToday.setUTCHours(23, 59, 59, 999);

  const andClauses = [
    { status: "published" },
    { targetAudience: { $in: audiences } },
    {
      $or: [
        { publishDate: { $lte: endOfToday } },
        { publishDate: null },
        { publishDate: { $exists: false } },
      ],
    },
    {
      $or: [
        { expiryDate: { $gte: startOfToday } },
        { expiryDate: null },
        { expiryDate: { $exists: false } },
      ],
    },
  ];

  if (ownerId) {
    andClauses.push({ createdBy: ownerId });
  }

  const validBranches = (branchIds || []).filter(Boolean);
  if (validBranches.length > 0) {
    andClauses.push({
      $or: [
        { branch: { $in: validBranches } },
        { branch: null },
        { branch: { $exists: false } },
      ],
    });
  }

  const validSections = (sections || []).filter((s) => s === "boys" || s === "girls");
  if (validSections.length > 0) {
    andClauses.push({
      $or: [
        { schoolSection: { $in: validSections } },
        { schoolSection: null },
        { schoolSection: { $exists: false } },
      ],
    });
  }

  const validClasses = (classIds || []).filter(Boolean);
  andClauses.push({
    $or: [
      { targetClass: { $size: 0 } },
      { targetClass: { $exists: false } },
      ...(validClasses.length > 0 ? [{ targetClass: { $in: validClasses } }] : []),
    ],
  });

  return { $and: andClauses };
};
