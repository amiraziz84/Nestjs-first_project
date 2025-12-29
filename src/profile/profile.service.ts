import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../aws/s3.service';

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private s3Service: S3Service,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        profileImage: true,
        isEmailVerified: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async uploadProfileImage(userId: string, file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Image is required');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) throw new NotFoundException('User not found');

    if (user.profileImage) {
      await this.s3Service.deleteImageByUrl(user.profileImage);
    }

    const imageUrl = await this.s3Service.uploadProfileImage(file);

    return this.prisma.user.update({
      where: { id: userId },
      data: { profileImage: imageUrl },
      select: {
        id: true,
        profileImage: true,
      },
    });
  }

  async deleteProfileImage(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.profileImage) {
      throw new BadRequestException('No profile image found');
    }

    await this.s3Service.deleteImageByUrl(user.profileImage);

    return this.prisma.user.update({
      where: { id: userId },
      data: { profileImage: null },
      select: {
        id: true,
        profileImage: true,
      },
    });
  }
}
