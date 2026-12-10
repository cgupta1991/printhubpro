import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { config } from '../config';

export class AuthController {
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Email and password are required',
        });
      }

      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          tenant: {
            include: {
              shops: {
                include: {
                  branches: true,
                },
              },
            },
          },
          branch: {
            include: {
              shop: true,
            },
          },
        },
      });

      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials or account disabled',
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      const token = jwt.sign(
        {
          userId: user.id,
          role: user.role,
          tenantId: user.tenantId,
          branchId: user.branchId,
        },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn as any }
      );

      const activeShop = user.branch?.shop || user.tenant?.shops?.[0];

      return res.json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            shopName: activeShop?.name || user.tenant?.name || 'My Print Shop',
            shopCode: activeShop?.shopCode || 'DEMO_01',
            upiId: activeShop?.upiId || (activeShop?.shopCode ? `${activeShop.shopCode.toLowerCase()}@upi` : 'shop@upi'),
            tenant: {
              id: user.tenant.id,
              name: user.tenant.name,
              plan: user.tenant.plan,
            },
            branch: user.branch
              ? {
                  id: user.branch.id,
                  name: user.branch.name,
                  shopId: user.branch.shop.id,
                  shopName: user.branch.shop.name,
                  shopCode: user.branch.shop.shopCode,
                  shop: {
                    id: user.branch.shop.id,
                    name: user.branch.shop.name,
                    shopCode: user.branch.shop.shopCode,
                    upiId: user.branch.shop.upiId,
                  },
                }
              : activeShop
              ? {
                  id: (activeShop as any).branches?.[0]?.id || 'main-branch',
                  name: (activeShop as any).branches?.[0]?.name || 'Main Counter',
                  shopId: activeShop.id,
                  shopName: activeShop.name,
                  shopCode: activeShop.shopCode,
                  shop: {
                    id: activeShop.id,
                    name: activeShop.name,
                    shopCode: activeShop.shopCode,
                    upiId: activeShop.upiId,
                  },
                }
              : null,
          },
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async me(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          tenant: {
            include: {
              shops: {
                include: {
                  branches: true,
                },
              },
            },
          },
          branch: {
            include: {
              shop: true,
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }

      const activeShop = user.branch?.shop || user.tenant?.shops?.[0];

      return res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          shopName: activeShop?.name || user.tenant?.name || 'My Print Shop',
          shopCode: activeShop?.shopCode || 'DEMO_01',
          upiId: activeShop?.upiId || (activeShop?.shopCode ? `${activeShop.shopCode.toLowerCase()}@upi` : 'shop@upi'),
          tenant: user.tenant,
          branch: user.branch,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Authenticated user changes their own login password (Shop Owner or Super Admin)
   */
  static async changePassword(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          error: 'Current password and new password are required',
        });
      }

      const trimmedNew = String(newPassword).trim();
      if (trimmedNew.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters long',
        });
      }

      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (!user || !user.isActive) {
        return res.status(404).json({ success: false, error: 'User account not found' });
      }

      const isValid = await bcrypt.compare(String(currentPassword), user.passwordHash);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          error: 'Current password is incorrect',
        });
      }

      const passwordHash = await bcrypt.hash(trimmedNew, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      await prisma.auditLog.create({
        data: {
          tenantId: user.tenantId,
          userId: user.id,
          action: 'PASSWORD_CHANGED',
          entityType: 'User',
          entityId: user.id,
          details: `Account password updated for ${user.email}`,
        },
      });

      return res.json({
        success: true,
        message: 'Password updated successfully',
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
