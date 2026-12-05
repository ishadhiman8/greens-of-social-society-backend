import mongoose from 'mongoose';

const managementMemberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [120, 'Name cannot exceed 120 characters.'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required.'],
      trim: true,
      minlength: [2, 'Designation must be at least 2 characters.'],
      maxlength: [140, 'Designation cannot exceed 140 characters.'],
    },
    badge: {
      type: String,
      trim: true,
      maxlength: [60, 'Badge cannot exceed 60 characters.'],
      default: 'Executive Leadership',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [800, 'Bio cannot exceed 800 characters.'],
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

const ManagementMember = mongoose.model('ManagementMember', managementMemberSchema);

export default ManagementMember;
