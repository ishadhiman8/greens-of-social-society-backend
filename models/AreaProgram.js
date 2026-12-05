import mongoose from 'mongoose';

export const AREA_TYPES = ['regional', 'working', 'cultural'];
export const AREA_CATEGORIES = ['beauty', 'vocational', 'sports', 'cultural'];

const areaProgramSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Program title is required.'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters.'],
      maxlength: [140, 'Title cannot exceed 140 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters.'],
      default: '',
    },
    area: {
      type: String,
      enum: {
        values: AREA_TYPES,
        message: 'Area must be regional, working, or cultural.',
      },
      default: 'regional',
    },
    categoryId: {
      type: String,
      enum: {
        values: AREA_CATEGORIES,
        message: 'Category must be beauty, vocational, sports, or cultural.',
      },
      default: 'vocational',
    },
    photo: {
      type: String,
      trim: true,
      maxlength: [600, 'Photo URL cannot exceed 600 characters.'],
      default: '',
    },
    illustration: {
      type: String,
      trim: true,
      maxlength: [60, 'Illustration key cannot exceed 60 characters.'],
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

const AreaProgram = mongoose.model('AreaProgram', areaProgramSchema);

export default AreaProgram;
