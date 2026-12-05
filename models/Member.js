import mongoose from 'mongoose';

export const MEMBER_CATEGORIES = [
  'Committee Member',
  'Leadership',
  'Coordinator',
  'Instructor',
  'Volunteer',
];

const memberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Member name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [120, 'Name cannot exceed 120 characters.'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required.'],
      trim: true,
      minlength: [2, 'Designation must be at least 2 characters.'],
      maxlength: [120, 'Designation cannot exceed 120 characters.'],
    },
    category: {
      type: String,
      enum: {
        values: MEMBER_CATEGORIES,
        message:
          'Category must be Committee Member, Leadership, Coordinator, Instructor, or Volunteer.',
      },
      default: 'Committee Member',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters.'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, 'Phone cannot exceed 25 characters.'],
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email cannot exceed 120 characters.'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [600, 'Bio cannot exceed 600 characters.'],
      default: '',
    },
    photoUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Photo URL cannot exceed 500 characters.'],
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

const Member = mongoose.model('Member', memberSchema);

export default Member;
