import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

// 주소의 `error` 값은 화면에 싣지 않는다. 임의의 문구를 보여 주는 통로가 되기 때문이다.
export default function Page() {
    return (
        <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
            <div className="w-full max-w-sm">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">문제가 생겼습니다</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <p className="text-sm text-muted-foreground">
                            로그인이나 인증을 마치지 못했습니다. 확인 메일의 링크는 한 번만, 일정
                            시간 안에만 쓸 수 있습니다. 다시 로그인해 주세요.
                        </p>
                        <Button asChild>
                            <Link href="/auth/login">로그인으로 이동</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
