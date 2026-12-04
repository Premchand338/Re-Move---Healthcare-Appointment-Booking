import { JointData } from '../types';

export const CLINICAL_JOINTS: Record<string, JointData> = {
  knee: {
    id: 'knee',
    name: 'Knee',
    anatomicalName: 'Knee joint and kneecap',
    category: 'Legs',
    biomechanics: 'Deceleration forces, patellar tracking, and meniscus shock absorption',
    coordinates: { x: 44, y: 68 },
    commonConcerns: [
      'Anterior knee ache descending stairs or downhill running',
      'Stiffness following prolonged sitting with bent knees (moviegoer sign)',
      'Lateral knee tightness during running past kilometer 5',
      'Patellar tendon sensitivity on sudden jump landing or deceleration'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['Q-Angle Alignment', 'VMO Activation Timing', 'Hamstring:Quad Ratio 0.65'],
    recommendedSpecialistId: 'sarah-chen'
  },
  spine: {
    id: 'spine',
    name: 'Lower back',
    anatomicalName: 'Lower spine and pelvis',
    category: 'Back',
    biomechanics: 'Rotational torque distribution, intra-abdominal pressure gating, and intervertebral shear dampening',
    coordinates: { x: 50, y: 48 },
    commonConcerns: [
      'Deep central ache during flexion when bending to tie shoelaces',
      'Radiating buttock or posterior thigh numbness upon prolonged sitting',
      'Morning lumbar lock requiring 20 minutes of gentle ambulation to resolve',
      'Loss of pelvic stability during heavy rotational athletic loading'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['Multifidus Sonography', 'Sorensen Endurance Test >120s', 'Slump Neurodynamics'],
    recommendedSpecialistId: 'marcus-vance'
  },
  shoulder: {
    id: 'shoulder',
    name: 'Shoulder',
    anatomicalName: 'Shoulder joint and shoulder blade',
    category: 'Arms',
    biomechanics: 'Multidirectional tri-planar range, scapular upward rotation, and rotator cuff force-coupling',
    coordinates: { x: 38, y: 28 },
    commonConcerns: [
      'Sharp catch in anterior shoulder during overhead reaches past 90 degrees',
      'Inability to sleep on affected shoulder due to dull throbbing ache',
      'Scapular winging or loss of rhythmic control when lowering arm',
      'Posterior capsule tightness leading to internal rotation deficit'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['Scapular Dyskinesis Test', 'Internal Rotation Deficit (GIRD) <15°', 'ER:IR Ratio 0.75'],
    recommendedSpecialistId: 'elena-rostova'
  },
  hip: {
    id: 'hip',
    name: 'Hip & groin',
    anatomicalName: 'Hip joint and pelvis',
    category: 'Legs',
    biomechanics: 'Weight-bearing tri-axial ground reaction absorption, gluteal propulsion, and femoroacetabular clearance',
    coordinates: { x: 45, y: 54 },
    commonConcerns: [
      'Pinching sensation in deep groin at bottom of squat or sitting in low car seats',
      'Lateral hip pain when lying on side (trochanteric pain syndrome)',
      'Trendelenburg gait or pelvic drop during unilateral stance and stair climbs',
      'Restricted hip internal rotation affecting golf or tennis swing torque'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['FADIR Test Clearance', 'Single Leg Pelvic Drop <3°', 'Abductor Peak Torque'],
    recommendedSpecialistId: 'elena-rostova'
  },
  ankle: {
    id: 'ankle',
    name: 'Ankle & foot',
    anatomicalName: 'Ankle, heel and arch',
    category: 'Legs',
    biomechanics: 'Plantarflexion elastic recoil, sagittal dorsiflexion glide, and rearfoot eversion shock mitigation',
    coordinates: { x: 44, y: 88 },
    commonConcerns: [
      'Stiff dorsiflexion restricting squat depth or descending curbs',
      'Recurrent inversion ankle rolls on uneven pavement or grass',
      'Morning Achilles tendon stiffness requiring eccentric warm-up',
      'Plantar fascia strain upon the first three steps out of bed'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['Weight-Bearing Lunge Test >10cm', 'Calf Raise Endurance >30 reps', 'Subtalar Neutral'],
    recommendedSpecialistId: 'sarah-chen'
  },
  cervical: {
    id: 'cervical',
    name: 'Neck',
    anatomicalName: 'Neck and upper back',
    category: 'Back',
    biomechanics: 'Ocular-vestibular proprioception, craniovertebral load buffering, and postural cervical lordosis',
    coordinates: { x: 50, y: 19 },
    commonConcerns: [
      'Tension headaches originating at skull base radiating to forehead',
      'Sharp pain when checking blind spot while driving',
      'Postural neck fatigue after 4 hours of desktop screen viewing',
      'Trap muscle spasm with tingling into hand along C6/C7 dermatome'
    ],
    clinicalEvidenceFocus:
      'Treatment plan is set by your physiotherapist after examining you.',
    successRate: '',
    keyIndicators: ['Craniocervical Flexion Test', 'Thoracic Kyphosis Angle', 'Upper Limb Tension Test'],
    recommendedSpecialistId: 'marcus-vance'
  }
};
