import { StyleSheet } from "react-native";
import { AppText } from "../ui";
import { theme } from "../../constants/theme";
import { splitLegalBlocks } from "./legalText";

/**
 * 서버 약관 본문을 그린다. 겹친 빈 줄은 하나로 줄이고, '제 N 조' 줄은 굵은 소제목으로 띄운다.
 * 마이페이지 약관 화면과 가입 약관 시트가 같은 모양으로 보이게 함께 쓴다.
 */
export function LegalBlocks({
  content,
  gapBeforeFirst = false,
}: {
  content: string;
  /** 위에 제목 등이 있으면 첫 덩어리도 위 간격을 둔다. */
  gapBeforeFirst?: boolean;
}) {
  return (
    <>
      {splitLegalBlocks(content).map((block, index) =>
        block.kind === "heading" ? (
          <AppText
            key={index}
            variant="body"
            weight="bold"
            accessibilityRole="header"
            style={index === 0 && !gapBeforeFirst ? null : styles.article}
            testID="legal-article-heading"
          >
            {block.text}
          </AppText>
        ) : (
          <AppText
            key={index}
            variant="body"
            style={index === 0 && !gapBeforeFirst ? null : styles.text}
          >
            {block.text}
          </AppText>
        ),
      )}
    </>
  );
}

const styles = StyleSheet.create({
  article: {
    marginTop: theme.spacing["6"],
  },
  text: {
    marginTop: theme.spacing["2"],
  },
});
