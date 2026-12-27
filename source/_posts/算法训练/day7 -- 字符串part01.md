---
title: 算法训练day7 -- 字符串part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day7 -- 字符串part01

### 344.反转字符串

- 力扣题目链接：[344. 反转字符串 - 力扣（LeetCode）](https://leetcode.cn/problems/reverse-string/description/)
- 文章讲解：[344.反转字符串 | 双指针 | 原地修改 | 代码随想录](https://programmercarl.com/0344.%E5%8F%8D%E8%BD%AC%E5%AD%97%E7%AC%A6%E4%B8%B2.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[字符串基础操作！ | LeetCode：344.反转字符串_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1fV4y17748/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

简单的双指针问题

```csharp
public class Solution {
    public void ReverseString(char[] s) {
        int left = 0;
        int right = s.Length - 1;
        char tmp;
        while (left < right){
            tmp = s[left];
            s[left++] = s[right];
            s[right--] = tmp;
        }
    }
}
```

### 541.反转字符串**II**

- 力扣题目链接：[541. 反转字符串 II - 力扣（LeetCode）](https://leetcode.cn/problems/reverse-string-ii/description/)
- 文章讲解：[541. 反转字符串II | 字符串反转 | 分段处理 | 代码随想录](https://programmercarl.com/0541.%E5%8F%8D%E8%BD%AC%E5%AD%97%E7%AC%A6%E4%B8%B2II.html)
- 视频讲解：[字符串操作进阶！ | LeetCode：541. 反转字符串II_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1dT411j7NN/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

还是用双指针解决

```csharp
public class Solution {
    public string ReverseStr(string s, int k) {
        int l = s.Length;
        int count = l / (2 * k);
        int leftrecord = 0;
        int left = leftrecord;
        int rightrecord = 2 * k - 1;
        int right = k - 1;
        char[] ans = s.ToCharArray();
        while (count-- != 0){
            while (left < right){
                char tmp;
                tmp = ans[left];
                ans[left++] = ans[right];
                ans[right--] = tmp;
            }
            rightrecord += 2 * k;
            leftrecord += 2 * k;
            left = leftrecord;
            right = rightrecord - k;
        }
        if (l % (2 * k) >= k){
            while (left < right){
                char tmp;
                tmp = ans[left];
                ans[left++] = ans[right];
                ans[right--] = tmp;
            }
        }
        else{
            right = l - 1;
            while (left < right){
                char tmp;
                tmp = ans[left];
                ans[left++] = ans[right];
                ans[right--] = tmp;
            }
        }
        return new string(ans) ;
    }
}
```

### 卡码网：54.替换数字

- 题目链接：[54. 替换数字（第八期模拟笔试）](https://kamacoder.com/problempage.php?pid=1064)
- 文章讲解：[替换数字 | 双指针 | 字符串替换 | 数组填充 | 代码随想录](https://programmercarl.com/kamacoder/0054.%E6%9B%BF%E6%8D%A2%E6%95%B0%E5%AD%97.html#%E6%80%9D%E8%B7%AF)

---

填充或者删除，后序处理线性数据结构，会高效的多

`//TODO`

‍
