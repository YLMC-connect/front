-- 스토어 스크린샷용 예시 데이터 (dev_connect_db). 회원 id 는 demo*, 나머지 id 는 9001 부터.
set names utf8mb4;
set @n = utc_timestamp(6) + interval 9 hour;
set @today = date(@n);

-- 회원
update users set user_status='1', approval_date=@n, mokjang_name='은혜목장', user_name='김하늘' where id='demo';
insert into users(id,email,password,phone,point,reg_date,role,user_name,user_status,mokjang_name) values
('demo1','demo1@example.com','x','01000009001',0,@n,'USER','이소망','1','은혜목장'),
('demo2','demo2@example.com','x','01000009002',0,@n,'USER','박믿음','1','사랑목장'),
('demo3','demo3@example.com','x','01000009003',0,@n,'USER','최사랑','1','기쁨목장'),
('demo4','demo4@example.com','x','01000009004',0,@n,'USER','정기쁨','1','평안목장'),
('demo5','demo5@example.com','x','01000009005',0,@n,'USER','한온유','1','은혜목장'),
('demo6','demo6@example.com','x','01000009006',0,@n,'USER','윤다솜','1','소망목장');

-- 홈: 다가오는 일정 · 주일 말씀 · 오늘의 QT
insert into schedule(id,part_id,title,content,start_at,end_at,color,is_use) values
(9001,5,'금요 성령집회','본당에서 함께 예배해요.',concat(@today,' 20:00:00'),concat(@today,' 22:00:00'),null,1),
(9002,5,'청년부 연합 찬양예배','교육관 3층',concat(@today + interval 1 day,' 14:00:00'),concat(@today + interval 1 day,' 16:00:00'),null,1),
(9003,5,'성탄 감사예배 준비 모임','성가대실',concat(@today + interval 1 day,' 18:00:00'),concat(@today + interval 1 day,' 19:30:00'),null,1);
insert into schedule(id,part_id,title,content,start_at,end_at,is_use) values (9004,5,'토요 새벽기도회','본당','2026-12-05 06:00:00','2026-12-05 07:00:00',1);
insert into sermons(id,source_key,title,sermon_date,bible_text,preacher,youtube_url,is_use) values
(9001,9001,'왜 두려워 하느냐?(사41:25~29)','2026-11-29','이사야 41장 25 ~ 29절','이재철 담임목사','https://www.youtube.com/watch?v=p1VFGqbLIik',1);
insert into daily_qt(id,source_key,title,qt_date,bible_text,content,is_use) values
(9001,9001,'2026. 12. 4. 금요일 ㅡ 이사야 44:21~45:7',@today,'이사야 44:21~45:7','<p>나는 너를 지은 여호와라. 오늘도 나를 잊지 않으시는 하나님을 기억해요.</p>',1);

-- 나눔
insert into share_categories(id,code,name,order_num,active,created_at) values
(9001,'LIVING','생활용품',2,b'1',@n),(9002,'BOOK','도서',3,b'1',@n),(9003,'KIDS','유아동',4,b'1',@n),
(9004,'FURNITURE','가구',5,b'1',@n),(9005,'KITCHEN','주방용품',6,b'1',@n);
insert into shares(id,title,content,status,category_code,item_status,location,author_id,view_count,created_at) values
(9001,'유아 그림책 10권 나눠요','아이가 커서 나눔해요. 깨끗하게 본 그림책 10권이에요.','AVAILABLE','KIDS','USED','교회 1층 로비','demo3',24,@n - interval 40 minute),
(9002,'원목 의자 두 개','이사하면서 나눔합니다. 튼튼하고 흔들림 없어요.','RESERVED','FURNITURE','USED','교회 주차장','demo2',18,@n - interval 3 hour),
(9003,'새 프라이팬 28cm','선물 받았는데 집에 같은 것이 있어 나눔해요. 포장 그대로예요.','AVAILABLE','KITCHEN','NEW','교회 1층 로비','demo1',31,@n - interval 1 day),
(9004,'곰 인형 나눔해요','세탁해 둔 곰 인형이에요. 필요하신 분 댓글 남겨 주세요.','AVAILABLE','KIDS','USED','교육관 2층','demo5',12,@n - interval 2 day),
(9005,'신앙 도서 5권','다 읽은 책이라 나눔합니다. 주일 예배 후에 받아 가실 수 있어요.','COMPLETED','BOOK','USED','교회 1층 로비','demo',9,@n - interval 3 day),
(9006,'화분과 물조리개','베란다 정리하면서 나눔해요. 초록 식물 좋아하시는 분!','AVAILABLE','LIVING','USED','교회 정문','demo4',15,@n - interval 4 day);
insert into attachments(id,ref_type,ref_id,original_name,saved_name,image_url,file_size,sort_order,created_at)
select id,'SHARE',id,concat(id,'.png'),concat(id,'.png'),concat('/images/shot/',id,'.png'),100000,0,@n from shares where id between 9001 and 9006;
insert into share_comments(id,share_id,author_id,content,created_at) values
(9001,9001,'demo6','안녕하세요, 받고 싶어요. 주일에 가능할까요?',@n - interval 30 minute),
(9002,9001,'demo3','네, 주일 2부 예배 후 1층 로비에서 만나요.',@n - interval 20 minute),
(9003,9003,'demo4','저 받고 싶어요!',@n - interval 5 hour);

-- 동행(소모임·봉사)
insert into communion_categories(id,code,name,order_num,active,created_at) values
(9001,'WORSHIP_STUDY','말씀·기도',1,b'1',@n),(9002,'HOBBY_CULTURE','취미·문화',2,b'1',@n),
(9003,'SPORTS_HEALTH','운동·건강',3,b'1',@n),(9004,'OTHER','기타',4,b'1',@n);
insert into communion(id,type,title,content,category_code,status,max_participants,current_participants,location,schedule,requires_approval,leader_id,created_at) values
(9001,'SMALL_GROUP','토요 성경통독 모임','매주 함께 성경을 읽고 나눠요. 처음이신 분도 환영해요.','WORSHIP_STUDY','RECRUITING',12,5,'교육관 2층','매주 토요일 오전 10시',1,'demo1',@n - interval 1 hour),
(9002,'SMALL_GROUP','주말 아침 걷기 모임','한강을 따라 가볍게 걸으며 교제해요.','SPORTS_HEALTH','RECRUITING',10,4,'교회 앞','격주 토요일 오전 8시',0,'demo',@n - interval 1 day),
(9003,'SMALL_GROUP','말씀 캘리그라피','좋아하는 말씀을 예쁘게 써 봐요. 도구는 준비해 드려요.','HOBBY_CULTURE','RECRUITING',8,6,'교육관 1층','매주 주일 오후 2시',0,'demo2',@n - interval 2 day),
(9004,'SMALL_GROUP','새벽 기도 동행','함께 새벽을 깨우며 기도해요.','WORSHIP_STUDY','RECRUITING',20,7,'본당','평일 새벽 5시 30분',0,'demo4',@n - interval 3 day),
(9005,'SMALL_GROUP','어린 자녀 부모 모임','육아 고민을 나누고 함께 기도해요.','OTHER','COMPLETED',8,8,'카페 열린문','매월 둘째 주 토요일',1,'demo5',@n - interval 5 day),
(9006,'VOLUNTEER','주일 주차 안내 봉사','예배 전후로 주차를 안내해요.','OTHER','RECRUITING',8,3,'교회 주차장','매주 주일 오전',0,'demo3',@n - interval 1 day),
(9007,'VOLUNTEER','어르신 반찬 나눔 봉사','반찬을 만들어 어르신께 전해요.','OTHER','RECRUITING',10,4,'교회 식당','매주 토요일 오전',0,'demo6',@n - interval 2 day);
insert into communion_members(communion_id,user_id,joined_at,status) values
(9001,'demo1',@n,'APPROVED'),(9001,'demo2',@n,'APPROVED'),(9001,'demo3',@n,'APPROVED'),(9001,'demo4',@n,'APPROVED'),(9001,'demo',@n,'APPROVED'),
(9002,'demo',@n,'APPROVED'),(9002,'demo1',@n,'APPROVED'),(9002,'demo5',@n,'APPROVED'),(9002,'demo6',@n,'APPROVED'),(9002,'demo3',@n,'PENDING'),
(9003,'demo2',@n,'APPROVED'),(9003,'demo3',@n,'APPROVED'),(9003,'demo4',@n,'APPROVED'),(9003,'demo5',@n,'APPROVED'),(9003,'demo6',@n,'APPROVED'),(9003,'demo1',@n,'APPROVED'),
(9004,'demo4',@n,'APPROVED'),(9004,'demo1',@n,'APPROVED'),(9004,'demo2',@n,'APPROVED'),(9004,'demo3',@n,'APPROVED'),(9004,'demo5',@n,'APPROVED'),(9004,'demo6',@n,'APPROVED'),(9004,'demo',@n,'APPROVED'),
(9005,'demo5',@n,'APPROVED'),(9006,'demo3',@n,'APPROVED'),(9006,'demo4',@n,'APPROVED'),(9006,'demo6',@n,'APPROVED'),
(9007,'demo6',@n,'APPROVED'),(9007,'demo1',@n,'APPROVED'),(9007,'demo2',@n,'APPROVED'),(9007,'demo5',@n,'APPROVED');
insert into communion_notices(id,communion_id,author_id,title,content,created_at) values
(9001,9002,'demo','이번 주 모임 안내','토요일 오전 8시에 교회 앞에서 만나요. 편한 운동화 신고 오세요.',@n),
(9002,9001,'demo1','이번 주 읽을 말씀','시편 1편부터 10편까지 읽어 와 주세요.',@n);

-- 기도
insert into prayer_categories(id,category_code,category_name,order_num,is_use,created_at) values
(9001,'HEALTH','건강',1,1,@n),(9002,'FAMILY','가정',2,1,@n),(9003,'JOB','직장·진로',3,1,@n),(9004,'FAITH','신앙',4,1,@n),(9005,'MISSION','선교',5,1,@n);
insert into prayer_cohorts(id,cohort_year,yoil,time_slot,cohort_name,description,start_date,end_date,status,active_flag,is_use,created_at)
select 9000+(y-1)*2+s+1,2026,y,if(s=0,'AM','PM'),concat(elt(y,'월','화','수','목','금','토'),'요일 ',if(s=0,'오전','오후'),' 기도방'),'함께 모여 중보기도해요.','2026-01-01','2026-12-31','ACTIVE',b'1',1,@n
from (select 1 y union select 2 union select 3 union select 4 union select 5 union select 6) a,(select 0 s union select 1) b;
-- 9009 = 금요일 오전 기도방
insert into prayer_cohort_members(id,cohort_id,user_id,member_role,join_type,joined_at,is_active,is_use,created_at) values
(9001,9009,'demo','MEMBER','APPLY','2026-10-01',b'1',1,@n),(9002,9009,'demo1','LEADER','ADMIN','2026-10-01',b'1',1,@n),
(9003,9009,'demo2','MEMBER','APPLY','2026-10-01',b'1',1,@n),(9004,9009,'demo3','MEMBER','APPLY','2026-10-01',b'1',1,@n),
(9005,9009,'demo4','MEMBER','APPLY','2026-10-01',b'1',1,@n),(9006,9009,'demo5','MEMBER','APPLY','2026-10-01',b'1',1,@n);
insert into prayer_completions(id,cohort_id,user_id,week_start_date,scheduled_date,completed_at,is_use,created_at) values
(9001,9009,'demo1',@today - interval (dayofweek(@today)-1) day,@today,@n - interval 2 hour,1,@n),
(9002,9009,'demo2',@today - interval (dayofweek(@today)-1) day,@today,@n - interval 90 minute,1,@n),
(9003,9009,'demo4',@today - interval (dayofweek(@today)-1) day,@today,@n - interval 1 hour,1,@n);
insert into prayer_completion_likes(id,completion_id,user_id,is_use,created_at) values
(9001,9001,'demo2',1,@n),(9002,9001,'demo4',1,@n),(9003,9002,'demo1',1,@n);
insert into prayer_weekday_topics(id,weekday,title,summary,content,order_num,is_active,is_use) values
(9001,1,'나라와 민족을 위해','이 땅에 평화와 정의가 흐르도록','나라를 다스리는 이들에게 지혜를 주시고, 이 땅에 평화가 있게 해 주세요.',1,1,1),
(9002,2,'교회와 목회자를 위해','말씀이 살아 있는 교회가 되도록','목회자에게 건강과 지혜를 주시고, 성도가 말씀으로 하나 되게 해 주세요.',1,1,1),
(9003,3,'다음 세대를 위해','자녀들이 믿음 안에서 자라도록','교회학교 아이들과 청년들이 하나님을 만나게 해 주세요.',1,1,1),
(9004,4,'선교사님들을 위해','복음이 땅끝까지 전해지도록','파송된 선교사님들의 건강과 사역을 지켜 주세요.',1,1,1),
(9005,5,'아픈 성도들을 위해','몸과 마음이 회복되도록','병상에 있는 성도들에게 치유와 위로를 주세요.',1,1,1),
(9006,6,'가정을 위해','서로 사랑하는 가정이 되도록','모든 가정에 화목과 평안을 주세요.',1,1,1),
(9007,7,'주일 예배를 위해','온 성도가 기쁨으로 예배하도록','예배하는 모든 자리에 성령님이 함께하시게 해 주세요.',1,1,1);
insert into prayer_topics(id,category_id,writer_user_id,writer_name,title,content,source_type,status,is_emergency,emergency_start_at,emergency_end_at,is_anonymous,answer_content,answered_at,received_at,is_use,created_at) values
(9001,9001,'demo3','최사랑','수술을 앞둔 어머니를 위해','다음 주 수술이 잘 끝나고 빨리 회복하시도록 함께 기도해 주세요.','APP','OPEN',b'1',@n - interval 1 day,@n + interval 6 day,b'0',null,null,@today - interval 1 day,1,@n - interval 1 day),
(9002,9002,'demo1','이소망','가정의 화목을 위해','서로 이해하고 사랑하는 가정이 되도록 기도 부탁드려요.','APP','OPEN',b'0',null,null,b'0',null,null,@today - interval 2 day,1,@n - interval 2 day),
(9003,9003,'demo2','박믿음','새로운 직장을 위해','좋은 일터를 만나 성실히 일할 수 있도록 기도해 주세요.','APP','OPEN',b'0',null,null,b'1',null,null,@today - interval 3 day,1,@n - interval 3 day),
(9004,9004,'demo','김하늘','말씀 묵상이 삶이 되도록','매일 아침 말씀으로 하루를 시작할 수 있도록 기도해 주세요.','APP','OPEN',b'0',null,null,b'0',null,null,@today - interval 4 day,1,@n - interval 4 day),
(9005,9005,'demo4','정기쁨','필리핀 단기선교팀을 위해','겨울 단기선교팀이 건강하게 다녀오도록 기도해 주세요.','APP','OPEN',b'0',null,null,b'0',null,null,@today - interval 5 day,1,@n - interval 5 day),
(9006,9002,'demo5','한온유','이사를 위한 기도','좋은 집을 만나도록 기도해 주세요.','APP','ANSWERED',b'0',null,null,b'0','함께 기도해 주셔서 좋은 집으로 이사했어요. 감사합니다.',@n - interval 1 day,@today - interval 20 day,1,@n - interval 20 day);

-- 삶공부: 기존 과정(1 생명의 삶, 4 새로운 삶, 5 경건의 삶)에 기수 추가
insert into life_study_cohorts(id,life_study_id,cohort_number,instructor,book_name,study_content,study_target,eligibility,study_place,start_date,end_date,life_study_date,status,user_num,week_count,yoil,is_use,created_at) values
(9001,1,10,'김요한 목사','생명의 삶','신앙의 기초를 함께 배워요.','모든 성도','등록 교인','교육관 2층','2026-03-01','2026-03-20','2026-04-01','COMPLETED',20,13,3,1,@n),
(9002,4,6,'이바울 목사','새로운 삶','변화된 삶을 함께 배워요.','생명의 삶 수료자','생명의 삶 수료','교육관 2층',@today - interval 5 day,@today + interval 20 day,@today + interval 30 day,'RECRUITING',20,13,6,1,@n),
(9003,5,4,'박디모데 목사','경건의 삶','경건의 훈련을 함께해요.','모든 성도','새로운 삶 수료','교육관 3층',@today - interval 2 day,@today + interval 25 day,@today + interval 35 day,'RECRUITING',16,13,2,1,@n);
insert into life_study_completions(cohort_id,life_study_id,user_id,attend_count,total_class_count,completed_at,is_use,created_at) values
(9001,1,'demo',13,13,'2026-06-30',1,@n);
insert into life_study_attend(id,cohorts_id,user_id,user_name,is_use,created_at) values
(9001,9001,'demo','김하늘',1,@n),(9002,9002,'demo1','이소망',1,@n),(9003,9002,'demo2','박믿음',1,@n),(9004,9003,'demo3','최사랑',1,@n);
insert into life_study_cohorts(id,life_study_id,cohort_number,instructor,book_name,study_content,study_target,eligibility,study_place,start_date,end_date,life_study_date,status,user_num,week_count,yoil,is_use,created_at) values (9004,2,8,'최베드로 목사','말씀의 삶(구약)','구약 성경을 처음부터 끝까지 함께 읽어요.','모든 성도','생명의 삶 수료','본당 소예배실','2026-12-01','2026-12-27','2027-01-06','RECRUITING',24,13,3,1,utc_timestamp()+interval 9 hour);
set @n=utc_timestamp()+interval 9 hour; update shares set created_at=case id when 9006 then @n-interval 40 minute when 9005 then @n-interval 3 hour when 9004 then @n-interval 1 day when 9003 then @n-interval 2 day when 9002 then @n-interval 3 day when 9001 then @n-interval 4 day end where id between 9001 and 9006;
update communion set status='RECRUITING', current_participants=5 where id=9005; delete from communion_members where communion_id=9005 and user_id<>'demo5'; insert into communion_members(communion_id,user_id,joined_at,status) values (9005,'demo1',utc_timestamp(),'APPROVED'),(9005,'demo2',utc_timestamp(),'APPROVED'),(9005,'demo4',utc_timestamp(),'APPROVED'),(9005,'demo6',utc_timestamp(),'APPROVED');
set @n=utc_timestamp(6)+interval 9 hour; insert into prayer_topics(id,category_id,writer_user_id,writer_name,title,content,source_type,status,is_emergency,is_anonymous,answer_content,answered_at,received_at,is_use,created_at) values (9007,9002,'demo','김하늘','부모님의 건강을 위해','부모님이 건강하게 겨울을 보내시도록 기도해 주세요.','APP','REVIEW',b'0',b'0',null,null,date(@n),1,@n - interval 2 hour),(9008,9003,'demo','김하늘','취업 준비 중인 동생을 위해','기도해 주신 덕분에 원하던 회사에 합격했어요.','APP','ANSWERED',b'0',b'0','동생이 원하던 회사에 합격했어요. 함께 기도해 주셔서 감사해요.',@n - interval 3 day,date(@n) - interval 30 day,1,@n - interval 30 day);
