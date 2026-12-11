import prisma from "../../db.js";
const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const normalize = (body, partial = false) => {
  const data = {};
  if (!partial || body.name !== undefined) {
    const name =
      typeof body.name === "string"
        ? body.name.trim().replace(/\s+/g, " ")
        : "";
    if (name.length < 2 || name.length > 100)
      return { error: "Category name must be between 2 and 100 characters." };
    data.name = name;
    data.slug = slugify(name);
  }
  for (const f of ["parentId", "image"])
    if (body[f] !== undefined) {
      if (body[f] !== null && typeof body[f] !== "string")
        return { error: `${f} must be text or null.` };
      data[f] = typeof body[f] === "string" ? body[f].trim() || null : null;
    }
  if (body.isActive !== undefined) {
    if (![true, false, "true", "false"].includes(body.isActive))
      return { error: "isActive must be true or false." };
    data.isActive = body.isActive === true || body.isActive === "true";
  }
  return { data };
};
export const listAdminCategories = async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: true } },
      },
      orderBy: { name: "asc" },
    });
    return res.json({ success: true, categories });
  } catch (error) {
    console.error("Admin categories failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load categories." });
  }
};
export const createAdminCategory = async (req, res) => {
  const { data, error } = normalize(req.body);
  if (error) return res.status(400).json({ success: false, message: error });
  try {
    if (
      data.parentId &&
      !(await prisma.category.findUnique({
        where: { id: data.parentId },
        select: { id: true },
      }))
    )
      return res
        .status(400)
        .json({ success: false, message: "Parent category not found." });
    const category = await prisma.category.create({
      data,
      include: { parent: true, children: true },
    });
    return res.status(201).json({ success: true, category });
  } catch (e) {
    if (e?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "Category slug already exists." });
    console.error("Create category failed:", e);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create category." });
  }
};
export const updateAdminCategory = async (req, res) => {
  const { data, error } = normalize(req.body, true);
  if (error) return res.status(400).json({ success: false, message: error });
  if (!Object.keys(data).length)
    return res
      .status(400)
      .json({ success: false, message: "Provide category fields to update." });
  try {
    const current = await prisma.category.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!current)
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    if (data.parentId) {
      let parent = data.parentId;
      const seen = new Set();
      while (parent) {
        if (parent === current.id)
          return res.status(400).json({
            success: false,
            message: "Category cannot be its own ancestor.",
          });
        if (seen.has(parent))
          return res.status(409).json({
            success: false,
            message: "Existing category hierarchy contains a cycle.",
          });
        seen.add(parent);
        const row = await prisma.category.findUnique({
          where: { id: parent },
          select: { parentId: true },
        });
        if (!row)
          return res
            .status(400)
            .json({ success: false, message: "Parent category not found." });
        parent = row.parentId;
      }
    }
    const category = await prisma.category.update({
      where: { id: current.id },
      data,
      include: { parent: true, children: true },
    });
    return res.json({ success: true, category });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "Category slug already exists." });
    console.error("Update category failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update category." });
  }
};
export const deleteAdminCategory = async (req, res) => {
  try {
    const cat = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { products: true, children: true } } },
    });
    if (!cat)
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    if (cat._count.products || cat._count.children)
      return res.status(409).json({
        success: false,
        message: "Move its products and child categories before deleting.",
      });
    await prisma.category.delete({ where: { id: cat.id } });
    return res.json({ success: true, message: "Category deleted." });
  } catch (error) {
    console.error("Delete category failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete category." });
  }
};
