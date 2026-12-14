import {createHash} from 'node:crypto';
export function guideDigest(guide){return createHash('sha256').update(JSON.stringify(guide)).digest('hex');}
export function eligibleGuide(guide,review,enabled){return enabled===true&&review?.status==='approved'&&review.slug===guide.slug&&review.digest===guideDigest(guide)&&Boolean(review.reviewed_at)&&typeof review.reviewer_credit==='string'&&review.reviewer_credit.trim().length>0&&review.editor_id!=null&&review.reviewer_id!=null&&String(review.editor_id)!==String(review.reviewer_id);}
