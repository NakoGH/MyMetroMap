import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

const router = Router();
const prisma = new PrismaClient();
const uploadDir = path.join(process.cwd(), 'uploads', 'backgrounds');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const extension = path.extname(file.originalname || '').toLowerCase() || '.png';
      cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${extension}`);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
    if (allowedTypes.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Format de fichier non supporté'));
  },
});

const userProfileSchema = z.object({
  profession: z.string().optional(),
  domicile: z.string().optional(),
  travail: z.string().optional(),
  mapType: z.string().optional(),
  geometry: z.string().optional(),
  lineColor: z.string().optional(),
  colorMode: z.string().optional(),
  modeAffichage: z.string().optional(),
  basemap: z.string().optional(),
  showMetroLines: z.boolean().optional(),
  showBusLines: z.boolean().optional(),
  showStationLabels: z.boolean().optional(),
  metroVisibleLines: z.array(z.string()).optional(),
  busVisibleLines: z.array(z.string()).optional(),
  displayMode: z.string().optional(),
  pathfindingMode: z.string().optional(),
  customBackgroundUrl: z.string().optional(),
  customBackgroundOpacity: z.number().optional(),
  customBackgroundScale: z.number().optional(),
  customBackgroundOffsetX: z.number().optional(),
  customBackgroundOffsetY: z.number().optional(),
  customBackgroundLocked: z.boolean().optional(),
});

const saveMapSchema = z.object({
  userProfile: userProfileSchema,
});

function generateSlug(): string {
  return randomBytes(6).toString('base64url');
}

// POST /api/maps/upload-background - Upload a custom background image
router.post('/maps/upload-background', upload.single('background'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'Aucun fichier envoyé' });
      return;
    }

    const imageUrl = `/uploads/backgrounds/${req.file.filename}`;
    res.status(201).json({
      success: true,
      imageUrl,
      size: req.file.size,
      mimeType: req.file.mimetype,
    });
  } catch (error) {
    console.error('Error uploading background image:', error);
    res.status(500).json({ success: false, error: "Erreur lors de l'upload de l'image" });
  }
});

// POST /api/maps - Save a map configuration and return a share slug
router.post('/maps', async (req: Request, res: Response) => {
  try {
    const { userProfile } = saveMapSchema.parse(req.body);

    let slug: string;
    let attempts = 0;
    do {
      slug = generateSlug();
      attempts++;
      if (attempts > 10) throw new Error('Could not generate unique slug');
    } while (await prisma.savedMap.findUnique({ where: { slug } }));

    const saved = await prisma.savedMap.create({
      data: { slug, userProfile },
    });

    console.log('Map saved:', saved.slug);

    res.status(201).json({
      success: true,
      slug: saved.slug,
      shareUrl: `/?share=${saved.slug}`,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Données invalides', details: error.errors });
    } else {
      console.error('Error saving map:', error);
      res.status(500).json({ success: false, error: 'Erreur lors de la sauvegarde de la carte' });
    }
  }
});

// GET /api/maps/:slug - Load a saved map configuration
router.get('/maps/:slug', async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug);
    const saved = await prisma.savedMap.findUnique({ where: { slug } });

    if (!saved) {
      res.status(404).json({ success: false, error: 'Carte introuvable' });
      return;
    }

    res.json({
      success: true,
      data: {
        userProfile: saved.userProfile,
        createdAt: saved.createdAt,
      },
    });
  } catch (error) {
    console.error('Error loading map:', error);
    res.status(500).json({ success: false, error: 'Erreur lors du chargement de la carte' });
  }
});

export default router;
