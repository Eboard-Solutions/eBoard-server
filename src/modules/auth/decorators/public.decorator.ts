import { SetMetadata } from '@nestjs/common';

// Custom decorator to mark routes as public (no authentication required)
export const Public = () => SetMetadata('isPublic', true);
