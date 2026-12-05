import mongoose from 'mongoose';

export const GALLERY_CATEGORIES = [
  'Social Activities',
  'Healthcare Programs',
  "Women's Empowerment",
  'Education & Training',
  'Sports Activities',
  'Cultural Programs',
  'Community Events',
];

const galleryItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters.'],
      default: '',
    },
    category: {
      type: String,
      enum: {
        values: GALLERY_CATEGORIES,
        message: 'Please select a valid gallery category.',
      },
      default: 'Community Events',
    },
    image: {
      type: String,
      trim: true,
      maxlength: [600, 'Image URL cannot exceed 600 characters.'],
      default: '',
    },
    illustration: {
      type: String,
      trim: true,
      maxlength: [60, 'Illustration key cannot exceed 60 characters.'],
      default: '',
    },
    isDocumentedPhoto: {
      type: Boolean,
      default: true,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [500, 'Caption cannot exceed 500 characters.'],
      default: '',
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const GalleryItem = mongoose.model('GalleryItem', galleryItemSchema);

export default GalleryItem;
