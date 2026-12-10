import { Request, Response, NextFunction } from 'express';

/**
 * Tenant Isolation Guard:
 * Ensures any query parameter, body parameter, or route parameter with tenantId matches req.user.tenantId
 * unless user is SUPER_ADMIN.
 */
export const enforceTenantIsolation = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  const requestedTenantId =
    req.params.tenantId || req.body.tenantId || req.query.tenantId;

  if (requestedTenantId && requestedTenantId !== req.user.tenantId) {
    return res.status(403).json({
      success: false,
      error: 'Security Violation: Cross-tenant data access is blocked',
    });
  }

  next();
};
